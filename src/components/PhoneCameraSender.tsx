import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  FlashlightOff,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Smartphone,
  ArrowLeft,
} from "lucide-react";

interface PhoneCameraSenderProps {
  initialCode: string;
}

type QualityId = "4k" | "1080p" | "720p";

const QUALITY_MAP: Record<QualityId, { label: string; width: number; height: number; maxBitrate: number }> = {
  "4k": { label: "4K UHD", width: 3840, height: 2160, maxBitrate: 10_000_000 },
  "1080p": { label: "1080p HD", width: 1920, height: 1080, maxBitrate: 6_000_000 },
  "720p": { label: "720p Fast", width: 1280, height: 720, maxBitrate: 3_000_000 },
};

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export default function PhoneCameraSender({ initialCode }: PhoneCameraSenderProps) {
  const [code, setCode] = useState(initialCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
  const [quality, setQuality] = useState<QualityId>("1080p");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [muted, setMuted] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [captureLabel, setCaptureLabel] = useState("");
  const [status, setStatus] = useState<"idle" | "connecting" | "waiting-host" | "streaming" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const isMountedRef = useRef(true);
  const facingModeRef = useRef<"environment" | "user">(facingMode);
  const qualityRef = useRef<QualityId>(quality);
  const mutedRef = useRef(muted);

  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);
  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const stopPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setTorchSupported(false);
    setTorchOn(false);
    setCaptureLabel("");
  }, []);

  const disconnectAll = useCallback(() => {
    stopPeer();
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    stopStream();
    try {
      wakeLockRef.current?.release().catch(() => undefined);
    } catch {
      // ignore
    }
    wakeLockRef.current = null;
    if (isMountedRef.current) {
      setStatus("idle");
    }
  }, [stopPeer, stopStream]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      disconnectAll();
    };
  }, [disconnectAll]);

  const acquireCamera = useCallback(async (targetFacing: "environment" | "user", targetQuality: QualityId) => {
    const q = QUALITY_MAP[targetQuality];
    let stream: MediaStream;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: targetFacing },
          width: { ideal: q.width },
          height: { ideal: q.height },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (firstErr) {
      const name = firstErr instanceof Error ? firstErr.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") throw firstErr;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: targetFacing } },
          audio: true,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: targetFacing } },
          audio: false,
        });
      }
    }

    const vTrack = stream.getVideoTracks()[0];
    if (vTrack) {
      try {
        await vTrack.applyConstraints({
          advanced: [
            { focusMode: "continuous" } as MediaTrackConstraintSet,
            { exposureMode: "continuous" } as MediaTrackConstraintSet,
            { whiteBalanceMode: "continuous" } as MediaTrackConstraintSet,
          ],
        });
      } catch {
        // optional hardware constraint
      }
      const caps = typeof vTrack.getCapabilities === "function"
        ? (vTrack.getCapabilities() as { torch?: boolean })
        : {};
      setTorchSupported(Boolean(caps.torch));
      setTorchOn(false);

      const s = vTrack.getSettings();
      if (s.width && s.height) {
        setCaptureLabel(`${s.width}×${s.height}${s.frameRate ? ` · ${Math.round(s.frameRate)}fps` : ""}`);
      }
    }

    stream.getAudioTracks().forEach((t) => {
      t.enabled = !mutedRef.current;
    });

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => undefined);
    }

    return stream;
  }, []);

  const sendMeta = useCallback((ws: WebSocket | null, facing: "environment" | "user", label: string) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: "phone-meta",
        facingMode: facing,
        captureLabel: label,
      }),
    );
  }, []);

  const createOfferToHost = useCallback(async () => {
    const ws = wsRef.current;
    const stream = streamRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !stream) return;

    stopPeer();
    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;

    const q = QUALITY_MAP[qualityRef.current];
    for (const track of stream.getTracks()) {
      const sender = pc.addTrack(track, stream);
      if (track.kind === "video") {
        try {
          const params = sender.getParameters();
          if (params.encodings && params.encodings.length > 0) {
            params.encodings[0].maxBitrate = q.maxBitrate;
            params.encodings[0].maxFramerate = 30;
            await sender.setParameters(params);
          }
        } catch {
          // ignore if browser rejects encoding override
        }
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ice", candidate: ev.candidate }));
      }
    };

    pc.onconnectionstatechange = () => {
      if (!isMountedRef.current) return;
      if (pc.connectionState === "connected") {
        setStatus("streaming");
        setErrorMsg(null);
      } else if (pc.connectionState === "connecting") {
        setStatus("connecting");
      } else if (pc.connectionState === "failed") {
        setStatus("error");
        setErrorMsg("Direct video link failed. Try disconnecting and connecting again on the same Wi-Fi network.");
      } else if (pc.connectionState === "disconnected") {
        setStatus("waiting-host");
      }
    };

    const offer = await pc.createOffer({
      offerToReceiveAudio: false,
      offerToReceiveVideo: false,
    });
    await pc.setLocalDescription(offer);
    ws.send(JSON.stringify({ type: "offer", sdp: pc.localDescription }));
    sendMeta(ws, facingModeRef.current, captureLabel);
  }, [captureLabel, sendMeta, stopPeer]);

  const switchPhoneCamera = useCallback(async (nextFacing: "environment" | "user", nextQuality?: QualityId) => {
    const targetQuality = nextQuality || qualityRef.current;
    try {
      const nextStream = await acquireCamera(nextFacing, targetQuality);
      const oldStream = streamRef.current;
      streamRef.current = nextStream;
      setFacingMode(nextFacing);
      if (nextQuality) setQuality(nextQuality);
      setCameraReady(true);

      const newVideoTrack = nextStream.getVideoTracks()[0];
      const newAudioTrack = nextStream.getAudioTracks()[0];

      if (pcRef.current) {
        for (const sender of pcRef.current.getSenders()) {
          if (sender.track?.kind === "video" && newVideoTrack) {
            await sender.replaceTrack(newVideoTrack);
          } else if (sender.track?.kind === "audio" && newAudioTrack) {
            await sender.replaceTrack(newAudioTrack);
          }
        }
      }

      if (oldStream) {
        oldStream.getTracks().forEach((t) => t.stop());
      }

      const s = newVideoTrack?.getSettings();
      const label = s?.width && s?.height ? `${s.width}×${s.height}${s.frameRate ? ` · ${Math.round(s.frameRate)}fps` : ""}` : "";
      sendMeta(wsRef.current, nextFacing, label);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not switch camera lens.",
      );
    }
  }, [acquireCamera, sendMeta]);

  const handleConnect = async () => {
    const cleanCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setErrorMsg("Enter the 6-character pairing code shown in your desktop Live Studio.");
      return;
    }
    setErrorMsg(null);
    setStatus("connecting");

    try {
      // Keep screen awake on mobile devices when supported
      const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> } };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request("screen").catch(() => null);
      }

      const stream = await acquireCamera(facingMode, quality);
      streamRef.current = stream;
      setCameraReady(true);

      const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/phone-cam`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "join", code: cleanCode, role: "phone" }));
      };

      ws.onmessage = async (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          if (msg["type"] === "joined") {
            if (msg["peerPresent"]) {
              setStatus("connecting");
              await createOfferToHost();
            } else {
              setStatus("waiting-host");
            }
          } else if (msg["type"] === "peer-joined" && msg["role"] === "host") {
            setStatus("connecting");
            await createOfferToHost();
          } else if (msg["type"] === "peer-left" && msg["role"] === "host") {
            stopPeer();
            setStatus("waiting-host");
          } else if (msg["type"] === "answer" && msg["sdp"] && pcRef.current) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg["sdp"] as RTCSessionDescriptionInit));
          } else if (msg["type"] === "ice" && msg["candidate"] && pcRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(msg["candidate"] as RTCIceCandidateInit)).catch(() => undefined);
          } else if (msg["type"] === "flip-camera") {
            const next = facingModeRef.current === "environment" ? "user" : "environment";
            await switchPhoneCamera(next);
          } else if (msg["type"] === "error") {
            setErrorMsg(String(msg["error"] || "Connection error."));
            setStatus("error");
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onerror = () => {
        if (!isMountedRef.current) return;
        setErrorMsg("Could not reach the studio signaling server.");
        setStatus("error");
      };

      ws.onclose = () => {
        if (!isMountedRef.current) return;
        stopPeer();
        if (streamRef.current) {
          setStatus((prev) => (prev === "idle" || prev === "error" ? prev : "waiting-host"));
        }
      };
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      setErrorMsg(
        name === "NotAllowedError" || name === "SecurityError"
          ? "Allow camera and microphone access in your phone browser, then tap Connect again."
          : err instanceof Error
            ? err.message
            : "Could not open phone camera.",
      );
      setStatus("error");
      stopStream();
    }
  };

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      streamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
      return next;
    });
  };

  const toggleTorch = async () => {
    const vTrack = streamRef.current?.getVideoTracks()[0];
    if (!vTrack || !torchSupported) return;
    const next = !torchOn;
    try {
      await vTrack.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const isConnected = status === "streaming" || status === "connecting" || status === "waiting-host";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#080604] text-[var(--cream)]">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-[var(--line)] bg-[#0f0c09] px-4 py-3">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] hover:text-white"
        >
          <ArrowLeft size={15} /> Studio
        </a>
        <div className="display text-base font-black tracking-[0.06em]">
          AZA <span className="gold-text">PHONE CAM</span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
            status === "streaming"
              ? "bg-emerald-950 text-emerald-300"
              : status === "waiting-host" || status === "connecting"
                ? "bg-[#241d10] text-[var(--gold)]"
                : "bg-[#1a1612] text-[var(--muted)]"
          }`}
        >
          <Radio size={11} className={status === "streaming" ? "animate-pulse" : ""} />
          {status === "streaming"
            ? "Live Link"
            : status === "waiting-host"
              ? "Waiting"
              : status === "connecting"
                ? "Linking"
                : "Ready"}
        </span>
      </header>

      {/* Camera Viewfinder */}
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover ${cameraReady ? "block" : "hidden"} ${
            facingMode === "user" ? "-scale-x-100" : ""
          }`}
        />

        {!cameraReady && (
          <div className="flex max-w-sm flex-col items-center px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold)]/50 bg-[#1a150e] text-[var(--gold)]">
              <Smartphone size={30} />
            </div>
            <h1 className="display mt-4 text-2xl font-black">Use Your Phone Camera</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Send crisp rear-camera video straight to your desktop AZA AURA Live Studio for recording and streaming.
            </p>
          </div>
        )}

        {captureLabel && (
          <div className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-[11px] font-bold text-[var(--gold)]">
            {captureLabel} · {facingMode === "environment" ? "Rear Lens" : "Front Lens"}
          </div>
        )}

        {status === "streaming" && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-900/85 px-3 py-1 text-[11px] font-bold text-emerald-100">
            <CheckCircle2 size={13} /> Streaming to Studio
          </div>
        )}
      </main>

      {/* Bottom Controls */}
      <section className="space-y-3 border-t border-[var(--line)] bg-[#0f0c09] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {errorMsg && (
          <p className="rounded-xl border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs text-red-100">
            {errorMsg}
          </p>
        )}

        {!isConnected && (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              placeholder="6-digit code"
              maxLength={6}
              aria-label="Pairing code"
              className="rounded-xl border border-[var(--line)] bg-black/60 px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-[0.28em] text-[var(--gold)] uppercase focus:border-[var(--gold)] focus:outline-none"
            />
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as QualityId)}
              aria-label="Camera quality"
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-bold text-white focus:border-[var(--gold)] focus:outline-none"
            >
              {(Object.keys(QUALITY_MAP) as QualityId[]).map((id) => (
                <option key={id} value={id}>
                  {QUALITY_MAP[id].label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              isConnected
                ? switchPhoneCamera(facingMode === "environment" ? "user" : "environment")
                : setFacingMode((m) => (m === "environment" ? "user" : "environment"))
            }
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 text-xs font-bold hover:border-[var(--gold)]"
          >
            <RefreshCw size={15} /> {facingMode === "environment" ? "Rear Cam" : "Front Cam"}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute mic" : "Mute mic"}
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
              muted ? "border-red-500/60 bg-red-950/60 text-red-200" : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--gold)]"
            }`}
          >
            {muted ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          {torchSupported && (
            <button
              type="button"
              onClick={toggleTorch}
              aria-label={torchOn ? "Turn flash off" : "Turn flash on"}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
                torchOn ? "border-[var(--gold)] bg-[var(--gold)] text-black" : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--cream)]"
              }`}
            >
              {torchOn ? <Flashlight size={18} /> : <FlashlightOff size={18} />}
            </button>
          )}
        </div>

        {!isConnected ? (
          <button
            type="button"
            onClick={handleConnect}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] text-sm font-black text-black hover:bg-[var(--gold-2)]"
          >
            <Camera size={18} /> Connect & Send Live Video
          </button>
        ) : (
          <button
            type="button"
            onClick={disconnectAll}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-red-600 text-sm font-black text-white hover:bg-red-500"
          >
            <CameraOff size={18} /> Disconnect Phone Camera
          </button>
        )}
      </section>
    </div>
  );
}
