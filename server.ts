import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { WebSocketServer, type WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  disconnectProvider,
  getExpectedOrigin,
  getOrCreateSession,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  isProviderConfigured,
  renderOAuthCallbackHtml,
  type OAuthProvider,
} from './server/oauthHelpers.ts';
import {
  BroadcastRelaySession,
  type RelayTarget,
  type TargetStatus,
} from './server/streamRelay.ts';
import { attachPhoneCamSignaling } from './server/phoneCamRelay.ts';

const execFileAsync = promisify(execFile);

const YOUTUBE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const YOUTUBE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube';

const INSTAGRAM_AUTH_URL = 'https://www.facebook.com/v21.0/dialog/oauth';
const INSTAGRAM_TOKEN_URL = 'https://graph.facebook.com/v21.0/oauth/access_token';
const INSTAGRAM_SCOPE = 'public_profile,pages_show_list,instagram_basic';

const DEFAULT_YOUTUBE_INGEST = 'rtmps://a.rtmps.youtube.com/live2';
const DEFAULT_INSTAGRAM_INGEST = 'rtmps://live-upload.instagram.com:443/rtmp/';

const MAX_CONCURRENT_BROADCASTS = 4;

const app = express();
// CRITICAL: Nginx terminates TLS and forwards X-Forwarded-Proto: https.
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

let ffmpegAvailableCache: boolean | null = null;
async function checkFfmpegAvailable(): Promise<boolean> {
  if (ffmpegAvailableCache !== null) return ffmpegAvailableCache;
  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 3000 });
    ffmpegAvailableCache = true;
  } catch {
    ffmpegAvailableCache = false;
  }
  return ffmpegAvailableCache;
}

function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function sanitizeHttpsUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

// ---------- OAuth status & initiation ----------

app.get('/api/auth/status', async (req: Request, res: Response) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const relayAvailable = await checkFfmpegAvailable();

  res.json({
    relayAvailable,
    callbackUrl: getRedirectUri('/auth/callback'),
    youtube: {
      configured: isProviderConfigured('youtube'),
      connected: Boolean(session?.youtube?.accessToken),
      accountName: session?.youtube?.accountName,
      accountHandle: session?.youtube?.accountHandle,
      avatarUrl: session?.youtube?.avatarUrl,
      subscriberCount: session?.youtube?.subscriberCount,
      activeBroadcast: session?.activeYouTubeBroadcast
        ? {
            broadcastId: session.activeYouTubeBroadcast.broadcastId,
            title: session.activeYouTubeBroadcast.title,
            watchUrl: session.activeYouTubeBroadcast.watchUrl,
            privacyStatus: session.activeYouTubeBroadcast.privacyStatus,
            lifeCycleStatus: session.activeYouTubeBroadcast.lifeCycleStatus,
            createdAt: session.activeYouTubeBroadcast.createdAt,
            hasServerKey: Boolean(session.activeYouTubeBroadcast.streamKey),
          }
        : null,
    },
    instagram: {
      configured: isProviderConfigured('instagram'),
      connected: Boolean(session?.instagram?.accessToken),
      accountName: session?.instagram?.accountName,
      accountHandle: session?.instagram?.accountHandle,
      avatarUrl: session?.instagram?.avatarUrl,
      followersCount: session?.instagram?.followersCount,
      hasBusinessAccount: Boolean(session?.instagram?.igBusinessId),
    },
  });
});

app.get('/api/auth/youtube/url', (_req: Request, res: Response) => {
  const clientId = process.env['YOUTUBE_CLIENT_ID'];
  if (!clientId || !process.env['YOUTUBE_CLIENT_SECRET']) {
    res.status(500).json({
      error: 'YouTube OAuth is not configured yet. Add YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState('youtube');
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: YOUTUBE_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  res.json({ url: `${YOUTUBE_AUTH_URL}?${params.toString()}` });
});

app.get('/api/auth/instagram/url', (_req: Request, res: Response) => {
  const clientId = process.env['INSTAGRAM_CLIENT_ID'];
  if (!clientId || !process.env['INSTAGRAM_CLIENT_SECRET']) {
    res.status(500).json({
      error: 'Instagram OAuth is not configured yet. Add INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET in Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState('instagram');
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: INSTAGRAM_SCOPE,
    state,
  });
  res.json({ url: `${INSTAGRAM_AUTH_URL}?${params.toString()}` });
});

// Shared callback handler registered with and without trailing slash
app.get(['/auth/callback', '/auth/callback/'], async (req: Request, res: Response) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  const provider = consumeOAuthState(state, stateNonce);
  if (error || !code || !provider) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, provider || undefined, error || 'Invalid or expired OAuth state'));
    return;
  }

  try {
    const existingSid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const { sessionId, session } = getOrCreateSession(existingSid);

    if (provider === 'youtube') {
      const tokenResp = await fetch(YOUTUBE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: process.env['YOUTUBE_CLIENT_ID'] || '',
          client_secret: process.env['YOUTUBE_CLIENT_SECRET'] || '',
          code,
          redirect_uri: getRedirectUri('/auth/callback'),
        }),
      });

      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        error_description?: string;
        error?: string;
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'YouTube token exchange failed');
      }

      // Fetch linked YouTube channel metadata
      let accountId: string | undefined;
      let accountName: string | undefined;
      let accountHandle: string | undefined;
      let avatarUrl: string | undefined;
      let subscriberCount: number | undefined;

      const chResp = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
      );
      if (chResp.ok) {
        const chData = (await chResp.json()) as {
          items?: Array<{
            id?: string;
            snippet?: {
              title?: string;
              customUrl?: string;
              thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
            };
            statistics?: { subscriberCount?: string };
          }>;
        };
        const ch = chData.items?.[0];
        if (ch) {
          accountId = ch.id;
          accountName = ch.snippet?.title;
          accountHandle = ch.snippet?.customUrl;
          avatarUrl = sanitizeHttpsUrl(
            ch.snippet?.thumbnails?.medium?.url || ch.snippet?.thumbnails?.default?.url,
          );
          if (ch.statistics?.subscriberCount) {
            subscriberCount = Number(ch.statistics.subscriberCount);
          }
        }
      }

      session.youtube = {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: tokenData.expires_in ? Date.now() + tokenData.expires_in * 1000 : undefined,
        accountId,
        accountName,
        accountHandle,
        avatarUrl,
        subscriberCount,
      };
    } else {
      // Instagram via Meta Graph API OAuth
      const params = new URLSearchParams({
        client_id: process.env['INSTAGRAM_CLIENT_ID'] || '',
        client_secret: process.env['INSTAGRAM_CLIENT_SECRET'] || '',
        redirect_uri: getRedirectUri('/auth/callback'),
        code,
      });
      const tokenResp = await fetch(`${INSTAGRAM_TOKEN_URL}?${params.toString()}`);
      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        expires_in?: number;
        error?: { message?: string };
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error?.message || 'Instagram token exchange failed');
      }

      let accountName: string | undefined;
      let accountHandle: string | undefined;
      let avatarUrl: string | undefined;
      let followersCount: number | undefined;
      let igBusinessId: string | undefined;

      // Try resolving linked Instagram Business/Creator account through Meta Pages
      const pagesResp = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count}&access_token=${encodeURIComponent(tokenData.access_token)}`,
      );
      if (pagesResp.ok) {
        const pagesData = (await pagesResp.json()) as {
          data?: Array<{
            instagram_business_account?: {
              id?: string;
              username?: string;
              name?: string;
              profile_picture_url?: string;
              followers_count?: number;
            };
          }>;
        };
        const ig = pagesData.data?.find((p) => p.instagram_business_account?.id)?.instagram_business_account;
        if (ig) {
          igBusinessId = ig.id;
          accountName = ig.name || ig.username;
          accountHandle = ig.username ? `@${ig.username}` : undefined;
          avatarUrl = sanitizeHttpsUrl(ig.profile_picture_url);
          followersCount = ig.followers_count;
        }
      }

      if (!accountName) {
        const meResp = await fetch(
          `https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${encodeURIComponent(tokenData.access_token)}`,
        );
        if (meResp.ok) {
          const meData = (await meResp.json()) as { name?: string };
          accountName = meData.name;
        }
      }

      session.instagram = {
        accessToken: tokenData.access_token,
        expiresAt: tokenData.expires_in ? Date.now() + tokenData.expires_in * 1000 : undefined,
        accountName,
        accountHandle,
        avatarUrl,
        followersCount,
        igBusinessId,
      };
    }

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true, provider));
  } catch (err) {
    console.error('OAuth callback error:', err instanceof Error ? err.message : 'Unknown error');
    // Avoid 502/503/504 (intercepted by AI Studio Nginx warmup.html)
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, provider, 'Account connection failed during token exchange'));
  }
});

app.post('/api/auth/disconnect', (req: Request, res: Response) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const provider = req.body?.provider as OAuthProvider | undefined;
  if (provider !== 'youtube' && provider !== 'instagram') {
    disconnectProvider(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ ok: true });
    return;
  }
  disconnectProvider(sid, provider);
  if (!getSession(sid)) {
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  }
  res.json({ ok: true });
});

// ---------- YouTube Live API proxy routes ----------

async function getValidYouTubeToken(sid: string | undefined): Promise<string | null> {
  const session = getSession(sid);
  if (!session?.youtube?.accessToken) return null;
  if (
    session.youtube.expiresAt &&
    session.youtube.expiresAt < Date.now() + 60_000 &&
    session.youtube.refreshToken &&
    process.env['YOUTUBE_CLIENT_ID'] &&
    process.env['YOUTUBE_CLIENT_SECRET']
  ) {
    try {
      const refreshResp = await fetch(YOUTUBE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: process.env['YOUTUBE_CLIENT_ID'] || '',
          client_secret: process.env['YOUTUBE_CLIENT_SECRET'] || '',
          refresh_token: session.youtube.refreshToken,
        }),
      });
      if (refreshResp.ok) {
        const refreshed = (await refreshResp.json()) as {
          access_token?: string;
          expires_in?: number;
        };
        if (refreshed.access_token) {
          session.youtube.accessToken = refreshed.access_token;
          if (refreshed.expires_in) {
            session.youtube.expiresAt = Date.now() + refreshed.expires_in * 1000;
          }
        }
      }
    } catch {
      // Keep existing token and let YouTube return 401 if invalid
    }
  }
  return session.youtube.accessToken;
}

app.get('/api/youtube/streams', async (req: Request, res: Response) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const token = await getValidYouTubeToken(sid);
  if (!token) {
    res.status(401).json({ error: 'Connect your YouTube account first.' });
    return;
  }

  try {
    const resp = await fetch(
      'https://www.googleapis.com/youtube/v3/liveStreams?part=snippet,status&mine=true&maxResults=10',
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const data = (await resp.json()) as {
      items?: Array<{
        id: string;
        snippet?: { title?: string };
        status?: { streamStatus?: string };
      }>;
      error?: { message?: string };
    };
    if (!resp.ok) {
      res.status(resp.status).json({ error: data.error?.message || 'Failed to load YouTube streams.' });
      return;
    }
    res.json({
      streams: (data.items || []).map((item) => ({
        id: item.id,
        title: item.snippet?.title || 'Untitled stream',
        status: item.status?.streamStatus || 'ready',
      })),
    });
  } catch {
    res.status(500).json({ error: 'Could not reach YouTube Live API.' });
  }
});

app.post('/api/youtube/broadcast', async (req: Request, res: Response) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const token = await getValidYouTubeToken(sid);
  if (!session || !token) {
    res.status(401).json({ error: 'Connect your YouTube account first.' });
    return;
  }

  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const title = (rawTitle || 'AZA AURA Live from Cape Town').slice(0, 95);
  const description = (typeof req.body?.description === 'string' ? req.body.description.trim() : '').slice(0, 1000);
  const privacyRaw = typeof req.body?.privacyStatus === 'string' ? req.body.privacyStatus : 'public';
  const privacyStatus = ['public', 'unlisted', 'private'].includes(privacyRaw) ? privacyRaw : 'public';

  try {
    // 1. Create broadcast
    const bResp = await fetch(
      'https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          snippet: {
            title,
            description: description || 'Feel the Aura. Cape Town to the World. Shop official AZA AURA merch.',
            scheduledStartTime: new Date(Date.now() + 5000).toISOString(),
          },
          status: {
            privacyStatus,
            selfDeclaredMadeForKids: false,
          },
          contentDetails: {
            enableAutoStart: true,
            enableAutoStop: true,
            latencyPreference: 'low',
          },
        }),
      },
    );
    const bData = (await bResp.json()) as {
      id?: string;
      status?: { lifeCycleStatus?: string; privacyStatus?: string };
      error?: { message?: string };
    };
    if (!bResp.ok || !bData.id) {
      res.status(bResp.status === 401 ? 401 : 400).json({
        error: bData.error?.message || 'Could not create YouTube broadcast. Make sure live streaming is enabled on your YouTube channel.',
      });
      return;
    }

    // 2. Create live stream ingestion resource
    const sResp = await fetch(
      'https://www.googleapis.com/youtube/v3/liveStreams?part=snippet,cdn,contentDetails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          snippet: { title: `${title} — Camera Feed` },
          cdn: {
            frameRate: 'variable',
            ingestionType: 'rtmp',
            resolution: 'variable',
          },
          contentDetails: { isReusable: false },
        }),
      },
    );
    const sData = (await sResp.json()) as {
      id?: string;
      cdn?: {
        ingestionInfo?: {
          ingestionAddress?: string;
          streamName?: string;
        };
      };
      error?: { message?: string };
    };
    if (!sResp.ok || !sData.id || !sData.cdn?.ingestionInfo?.streamName) {
      res.status(400).json({
        error: sData.error?.message || 'Could not create YouTube ingest stream.',
      });
      return;
    }

    // 3. Bind broadcast to live stream
    const bindResp = await fetch(
      `https://www.googleapis.com/youtube/v3/liveBroadcasts/bind?id=${encodeURIComponent(bData.id)}&part=id,contentDetails&streamId=${encodeURIComponent(sData.id)}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (!bindResp.ok) {
      const bindErr = (await bindResp.json().catch(() => ({}))) as { error?: { message?: string } };
      res.status(400).json({ error: bindErr.error?.message || 'Failed to bind broadcast to camera stream.' });
      return;
    }

    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(bData.id)}`;
    session.activeYouTubeBroadcast = {
      broadcastId: bData.id,
      streamId: sData.id,
      title,
      watchUrl,
      ingestionAddress: sData.cdn.ingestionInfo.ingestionAddress || DEFAULT_YOUTUBE_INGEST,
      streamKey: sData.cdn.ingestionInfo.streamName,
      privacyStatus: bData.status?.privacyStatus || privacyStatus,
      lifeCycleStatus: bData.status?.lifeCycleStatus || 'ready',
      createdAt: new Date().toISOString(),
    };

    res.json({
      broadcast: {
        broadcastId: bData.id,
        title,
        watchUrl,
        privacyStatus: session.activeYouTubeBroadcast.privacyStatus,
        lifeCycleStatus: session.activeYouTubeBroadcast.lifeCycleStatus,
        createdAt: session.activeYouTubeBroadcast.createdAt,
        hasServerKey: true,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to create YouTube Live broadcast.' });
  }
});

app.post('/api/youtube/broadcast/transition', async (req: Request, res: Response) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  const token = await getValidYouTubeToken(sid);
  if (!session?.activeYouTubeBroadcast || !token) {
    res.status(401).json({ error: 'No active YouTube broadcast found.' });
    return;
  }

  const nextStatus = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!['testing', 'live', 'complete'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid broadcast transition status.' });
    return;
  }

  try {
    const resp = await fetch(
      `https://www.googleapis.com/youtube/v3/liveBroadcasts/transition?broadcastStatus=${encodeURIComponent(nextStatus)}&id=${encodeURIComponent(session.activeYouTubeBroadcast.broadcastId)}&part=status`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const data = (await resp.json()) as {
      status?: { lifeCycleStatus?: string };
      error?: { message?: string };
    };
    if (!resp.ok) {
      res.status(400).json({ error: data.error?.message || 'Broadcast transition failed.' });
      return;
    }

    session.activeYouTubeBroadcast.lifeCycleStatus = data.status?.lifeCycleStatus || nextStatus;
    res.json({ lifeCycleStatus: session.activeYouTubeBroadcast.lifeCycleStatus });
  } catch {
    res.status(500).json({ error: 'Could not transition YouTube broadcast.' });
  }
});

// ---------- Instagram Graph API live status ----------

app.get('/api/instagram/live-media', async (req: Request, res: Response) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  if (!session?.instagram?.accessToken) {
    res.status(401).json({ error: 'Connect your Instagram account first.' });
    return;
  }
  if (!session.instagram.igBusinessId) {
    res.json({
      liveMedia: [],
      note: 'No Instagram Business or Creator account linked to a Meta Page was detected on this login.',
    });
    return;
  }
  try {
    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(session.instagram.igBusinessId)}/live_media?fields=id,caption,permalink,status,timestamp&access_token=${encodeURIComponent(session.instagram.accessToken)}`,
    );
    const data = (await resp.json()) as {
      data?: Array<{
        id: string;
        caption?: string;
        permalink?: string;
        status?: string;
        timestamp?: string;
      }>;
      error?: { message?: string };
    };
    if (!resp.ok) {
      res.status(400).json({ error: data.error?.message || 'Failed to read Instagram live media.' });
      return;
    }
    res.json({
      liveMedia: (data.data || []).map((m) => ({
        id: m.id,
        caption: m.caption,
        permalink: sanitizeHttpsUrl(m.permalink),
        status: m.status,
        timestamp: m.timestamp,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Could not reach Instagram Graph API.' });
  }
});

// ---------- Video MP4 export (for YouTube & Instagram posting) ----------

let activeConversions = 0;
const MAX_CONCURRENT_CONVERSIONS = 2;

app.post(
  '/api/video/to-mp4',
  express.raw({ type: ['video/*', 'application/octet-stream'], limit: '150mb' }),
  async (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const hasFfmpeg = await checkFfmpegAvailable();
    if (!hasFfmpeg) {
      res.status(500).json({ error: 'Server video converter is unavailable right now.' });
      return;
    }
    if (activeConversions >= MAX_CONCURRENT_CONVERSIONS) {
      res.status(429).json({ error: 'Converter is busy. Please try again in a few seconds.' });
      return;
    }
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length < 1024) {
      res.status(400).json({ error: 'Recorded video payload is empty or invalid.' });
      return;
    }

    activeConversions += 1;
    const jobId = crypto.randomUUID();
    const tmpDir = os.tmpdir();
    const inputPath = path.join(tmpDir, `aza-in-${jobId}.webm`);
    const outputPath = path.join(tmpDir, `aza-out-${jobId}.mp4`);

    try {
      await fs.writeFile(inputPath, body);

      await new Promise<void>((resolve, reject) => {
        const proc = spawn(
          'ffmpeg',
          [
            '-y',
            '-hide_banner',
            '-loglevel', 'error',
            '-i', inputPath,
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-crf', '18',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-ar', '48000',
            outputPath,
          ],
          { shell: false },
        );
        const timer = setTimeout(() => {
          proc.kill('SIGKILL');
          reject(new Error('Video conversion timed out.'));
        }, 120_000);
        proc.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
        proc.on('close', (code) => {
          clearTimeout(timer);
          if (code === 0) resolve();
          else reject(new Error('Failed to convert recording to MP4.'));
        });
      });

      const mp4Buffer = await fs.readFile(outputPath);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', 'attachment; filename="aza-aura-clip.mp4"');
      res.send(mp4Buffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'MP4 conversion failed.',
      });
    } finally {
      activeConversions = Math.max(0, activeConversions - 1);
      await fs.unlink(inputPath).catch(() => undefined);
      await fs.unlink(outputPath).catch(() => undefined);
    }
  },
);

// ---------- Start HTTP + WebSocket FFmpeg Relay + Vite ----------

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 12 * 1024 * 1024 });
  const phoneCamWss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  attachPhoneCamSignaling(phoneCamWss);
  const activeRelays = new Set<BroadcastRelaySession>();

  server.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/ws/stream' && urlPath !== '/ws/phone-cam') {
      return;
    }
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }
    if (urlPath === '/ws/phone-cam') {
      phoneCamWss.handleUpgrade(req, socket, head, (ws) => {
        phoneCamWss.emit('connection', ws, req);
      });
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    let relay: BroadcastRelaySession | null = null;
    let statsTimer: ReturnType<typeof setInterval> | null = null;
    const cookies = parseCookieHeader(req.headers.cookie);
    const sid = cookies[SESSION_COOKIE_NAME];

    const sendJson = (payload: Record<string, unknown>) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    const cleanup = () => {
      if (statsTimer) {
        clearInterval(statsTimer);
        statsTimer = null;
      }
      if (relay) {
        activeRelays.delete(relay);
        relay.stop();
        relay = null;
      }
    };

    ws.on('message', async (data, isBinary) => {
      if (isBinary) {
        if (relay) {
          const buf = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
          relay.writeChunk(buf);
        }
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString('utf8')) as Record<string, unknown>;
      } catch {
        sendJson({ type: 'error', error: 'Invalid control message.' });
        return;
      }

      if (msg['type'] === 'stop') {
        const finalStats = relay?.getStats();
        cleanup();
        sendJson({ type: 'stopped', stats: finalStats });
        return;
      }

      if (msg['type'] === 'start') {
        if (relay) {
          sendJson({ type: 'error', error: 'Broadcast is already running.' });
          return;
        }
        if (activeRelays.size >= MAX_CONCURRENT_BROADCASTS) {
          sendJson({ type: 'error', error: 'Relay capacity reached. Try again shortly.' });
          return;
        }
        const hasFfmpeg = await checkFfmpegAvailable();
        if (!hasFfmpeg) {
          sendJson({ type: 'error', error: 'Server video relay (FFmpeg) is unavailable.' });
          return;
        }

        const targets: RelayTarget[] = [];
        const session = getSession(sid);

        // YouTube target (either linked OAuth broadcast, linked existing stream ID, or manual stream key)
        const yt = (msg['youtube'] || {}) as Record<string, unknown>;
        if (yt['enabled'] === true) {
          if (yt['mode'] === 'linked') {
            const active = session?.activeYouTubeBroadcast;
            if (!active?.streamKey) {
              sendJson({
                type: 'error',
                error: 'No active YouTube broadcast found. Create one in YouTube Setup or paste a stream key.',
              });
              return;
            }
            targets.push({
              platform: 'youtube',
              serverUrl: active.ingestionAddress || DEFAULT_YOUTUBE_INGEST,
              streamKey: active.streamKey,
            });
          } else {
            targets.push({
              platform: 'youtube',
              serverUrl: typeof yt['serverUrl'] === 'string' && yt['serverUrl'].trim()
                ? yt['serverUrl'].trim()
                : DEFAULT_YOUTUBE_INGEST,
              streamKey: typeof yt['streamKey'] === 'string' ? yt['streamKey'].trim() : '',
            });
          }
        }

        // Instagram target (Live Producer RTMPS stream key)
        const ig = (msg['instagram'] || {}) as Record<string, unknown>;
        if (ig['enabled'] === true) {
          targets.push({
            platform: 'instagram',
            serverUrl: typeof ig['serverUrl'] === 'string' && ig['serverUrl'].trim()
              ? ig['serverUrl'].trim()
              : DEFAULT_INSTAGRAM_INGEST,
            streamKey: typeof ig['streamKey'] === 'string' ? ig['streamKey'].trim() : '',
          });
        }

        if (targets.length === 0) {
          sendJson({ type: 'error', error: 'Enable YouTube or Instagram before going live.' });
          return;
        }

        try {
          relay = new BroadcastRelaySession({
            width: Number(msg['width']) || 1280,
            height: Number(msg['height']) || 720,
            fps: Number(msg['fps']) || 30,
            videoBitrateKbps: Number(msg['videoBitrateKbps']) || 4500,
            targets,
            onStatus: (statuses: TargetStatus[], encoderError?: string) => {
              sendJson({
                type: 'status',
                statuses,
                encoderError,
              });
            },
          });
          activeRelays.add(relay);
          sendJson({ type: 'started' });

          statsTimer = setInterval(() => {
            if (relay) {
              const stats = relay.getStats();
              sendJson({
                type: 'stats',
                bytesIn: stats.bytesIn,
                uptimeSec: stats.uptimeSec,
                statuses: stats.statuses,
              });
            }
          }, 2000);
        } catch (err) {
          cleanup();
          sendJson({
            type: 'error',
            error: err instanceof Error ? err.message : 'Failed to start broadcast relay.',
          });
        }
      }
    });

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`AZA AURA server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
