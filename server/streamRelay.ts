import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';

export type StreamPlatform = 'youtube' | 'instagram';

export interface RelayTarget {
  platform: StreamPlatform;
  serverUrl: string;
  streamKey: string;
}

export interface TargetStatus {
  platform: StreamPlatform;
  state: 'connecting' | 'live' | 'error' | 'stopped';
  message?: string;
}

const ALLOWED_RTMP_HOSTS: Record<StreamPlatform, ReadonlySet<string>> = {
  youtube: new Set([
    'a.rtmps.youtube.com',
    'b.rtmps.youtube.com',
    'x.rtmps.youtube.com',
    'a.rtmp.youtube.com',
    'b.rtmp.youtube.com',
    'x.rtmp.youtube.com',
  ]),
  instagram: new Set([
    'live-upload.instagram.com',
    'edgetee-upload.instagram.com',
  ]),
};

const SAFE_STREAM_KEY_RE = /^[A-Za-z0-9._~=?&:/-]{4,512}$/;

export function validateRtmpTarget(target: RelayTarget): {
  valid: boolean;
  fullUrl?: string;
  error?: string;
} {
  if (!target || (target.platform !== 'youtube' && target.platform !== 'instagram')) {
    return { valid: false, error: 'Unsupported streaming destination.' };
  }

  const trimmedServer = String(target.serverUrl || '').trim();
  const trimmedKey = String(target.streamKey || '').trim();

  if (!trimmedKey || !SAFE_STREAM_KEY_RE.test(trimmedKey) || trimmedKey.startsWith('-')) {
    return { valid: false, error: `Invalid ${target.platform} stream key format.` };
  }
  if (/\s|\r|\n/.test(trimmedServer) || /\s|\r|\n/.test(trimmedKey)) {
    return { valid: false, error: 'Invalid characters in stream destination.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmedServer);
  } catch {
    return { valid: false, error: `Invalid ${target.platform} RTMP server URL.` };
  }

  if (parsed.protocol !== 'rtmps:' && parsed.protocol !== 'rtmp:') {
    return { valid: false, error: 'Only RTMP/RTMPS destinations are allowed.' };
  }

  const allowedHosts = ALLOWED_RTMP_HOSTS[target.platform];
  if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
    return {
      valid: false,
      error: `Unrecognized ${target.platform} ingest host (${parsed.hostname}).`,
    };
  }

  const basePath = parsed.pathname.replace(/\/+$/, '');
  const safeKey = trimmedKey.replace(/^\/+/, '');
  const fullUrl = `${parsed.protocol}//${parsed.host}${basePath}/${safeKey}${parsed.search}`;
  return { valid: true, fullUrl };
}

export interface ActiveBroadcastOptions {
  width: number;
  height: number;
  fps: number;
  videoBitrateKbps: number;
  targets: RelayTarget[];
  onStatus: (statuses: TargetStatus[], encoderError?: string) => void;
}

interface PublisherHandle {
  platform: StreamPlatform;
  process: ChildProcessWithoutNullStreams;
  status: TargetStatus;
}

export class BroadcastRelaySession {
  private encoder: ChildProcessWithoutNullStreams | null = null;
  private publishers: PublisherHandle[] = [];
  private closed = false;
  private bytesIn = 0;
  private startedAt = Date.now();
  private onStatus: ActiveBroadcastOptions['onStatus'];

  constructor(opts: ActiveBroadcastOptions) {
    this.onStatus = opts.onStatus;

    const validated: Array<{ platform: StreamPlatform; fullUrl: string }> = [];
    for (const t of opts.targets) {
      const check = validateRtmpTarget(t);
      if (!check.valid || !check.fullUrl) {
        throw new Error(check.error || `Invalid target for ${t.platform}`);
      }
      validated.push({ platform: t.platform, fullUrl: check.fullUrl });
    }

    if (validated.length === 0) {
      throw new Error('Select at least one streaming destination.');
    }

    const safeFps = Math.min(60, Math.max(15, Math.round(opts.fps || 30)));
    const safeBitrate = Math.min(12000, Math.max(1200, Math.round(opts.videoBitrateKbps || 4500)));
    const gop = safeFps * 2;
    const safeWidth = Math.min(3840, Math.max(480, Math.round(opts.width || 1280)));
    const safeHeight = Math.min(2160, Math.max(480, Math.round(opts.height || 720)));

    // Single H.264 + AAC transcode outputting MPEG-TS so we can fan out to
    // YouTube & Instagram simultaneously without double CPU encoding.
    const encoderArgs = [
      '-hide_banner',
      '-loglevel', 'error',
      '-fflags', '+genpts+discardcorrupt',
      '-i', 'pipe:0',
      '-map', '0:v:0',
      '-map', '0:a:0?',
      '-vf', `scale=${safeWidth}:${safeHeight}:force_original_aspect_ratio=decrease,pad=${safeWidth}:${safeHeight}:(ow-iw)/2:(oh-ih)/2,format=yuv420p`,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-profile:v', 'main',
      '-r', String(safeFps),
      '-b:v', `${safeBitrate}k`,
      '-maxrate', `${safeBitrate}k`,
      '-bufsize', `${safeBitrate * 2}k`,
      '-g', String(gop),
      '-keyint_min', String(gop),
      '-sc_threshold', '0',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ar', '44100',
      '-ac', '2',
      '-f', 'mpegts',
      'pipe:1',
    ];

    this.encoder = spawn('ffmpeg', encoderArgs, { shell: false });

    this.publishers = validated.map((dest) => {
      const pubArgs = [
        '-hide_banner',
        '-loglevel', 'error',
        '-i', 'pipe:0',
        '-c', 'copy',
        '-bsf:a', 'aac_adtstoasc',
        '-flvflags', 'no_duration_filesize',
        '-f', 'flv',
        dest.fullUrl,
      ];
      const proc = spawn('ffmpeg', pubArgs, { shell: false });
      const handle: PublisherHandle = {
        platform: dest.platform,
        process: proc,
        status: { platform: dest.platform, state: 'connecting' },
      };

      let stderrBuf = '';
      proc.stderr.on('data', (chunk: Buffer) => {
        const text = chunk.toString('utf8');
        stderrBuf = (stderrBuf + text).slice(-400);
        // Never leak stream keys back to client or logs
        const sanitized = stderrBuf.replace(/rtmps?:\/\/[^\s]+/gi, '[RTMP_ENDPOINT]');
        if (/error|failed|refused|denied|401|403|broken pipe/i.test(sanitized)) {
          handle.status = {
            platform: dest.platform,
            state: 'error',
            message: 'Connection rejected or dropped by destination. Verify your stream key.',
          };
          this.emitStatus();
        }
      });

      proc.stdin.on('error', () => {
        // Ignore EPIPE when publisher exits
      });

      proc.on('error', () => {
        handle.status = {
          platform: dest.platform,
          state: 'error',
          message: 'Unable to start FFmpeg relay process.',
        };
        this.emitStatus();
      });

      proc.on('close', (code) => {
        if (!this.closed && handle.status.state !== 'error') {
          handle.status = {
            platform: dest.platform,
            state: code === 0 ? 'stopped' : 'error',
            message:
              code === 0
                ? 'Stream ended.'
                : `Relay disconnected (code ${code ?? 'unknown'}). Check your stream key.`,
          };
          this.emitStatus();
        }
      });

      return handle;
    });

    let encoderStderr = '';
    this.encoder.stderr.on('data', (chunk: Buffer) => {
      encoderStderr = (encoderStderr + chunk.toString('utf8')).slice(-400);
    });

    this.encoder.stdin.on('error', () => {
      // Ignore EPIPE on shutdown
    });

    this.encoder.stdout.on('data', (chunk: Buffer) => {
      if (this.closed) return;
      for (const pub of this.publishers) {
        if (pub.status.state === 'connecting') {
          pub.status = { platform: pub.platform, state: 'live' };
          this.emitStatus();
        }
        if (pub.process.stdin.writable && !pub.process.killed) {
          pub.process.stdin.write(chunk);
        }
      }
    });

    this.encoder.on('error', () => {
      if (!this.closed) {
        this.emitStatus('Video encoder failed to start.');
        this.stop();
      }
    });

    this.encoder.on('close', (code) => {
      if (!this.closed && code !== 0) {
        const cleanMsg = encoderStderr
          ? encoderStderr.replace(/rtmps?:\/\/[^\s]+/gi, '[RTMP_ENDPOINT]').trim()
          : `Encoder stopped unexpectedly (code ${code ?? 'unknown'}).`;
        this.emitStatus(cleanMsg.slice(0, 180));
        this.stop();
      }
    });

    this.emitStatus();
  }

  private emitStatus(encoderError?: string) {
    this.onStatus(
      this.publishers.map((p) => ({ ...p.status })),
      encoderError,
    );
  }

  public writeChunk(data: Buffer): void {
    if (this.closed || !this.encoder || !this.encoder.stdin.writable) return;
    this.bytesIn += data.length;
    this.encoder.stdin.write(data);
  }

  public getStats() {
    return {
      bytesIn: this.bytesIn,
      uptimeSec: Math.max(0, Math.round((Date.now() - this.startedAt) / 1000)),
      statuses: this.publishers.map((p) => ({ ...p.status })),
    };
  }

  public stop(): void {
    if (this.closed) return;
    this.closed = true;

    const killProc = (proc: ChildProcessWithoutNullStreams | null) => {
      if (!proc) return;
      try {
        if (proc.stdin.writable) proc.stdin.end();
      } catch {
        // ignore
      }
      try {
        proc.kill('SIGTERM');
      } catch {
        // ignore
      }
      setTimeout(() => {
        try {
          if (!proc.killed) proc.kill('SIGKILL');
        } catch {
          // ignore
        }
      }, 1500).unref();
    };

    killProc(this.encoder);
    this.encoder = null;
    for (const pub of this.publishers) {
      if (pub.status.state !== 'error') {
        pub.status = { platform: pub.platform, state: 'stopped' };
      }
      killProc(pub.process);
    }
    this.emitStatus();
  }
}
