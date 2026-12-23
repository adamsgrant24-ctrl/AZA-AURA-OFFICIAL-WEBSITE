import crypto from 'node:crypto';

export type OAuthProvider = 'youtube' | 'instagram';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;

export interface ProviderTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  accountId?: string;
  accountName?: string;
  accountHandle?: string;
  avatarUrl?: string;
  followersCount?: number;
  subscriberCount?: number;
  igBusinessId?: string;
}

export interface ActiveYouTubeBroadcast {
  broadcastId: string;
  streamId: string;
  title: string;
  watchUrl: string;
  ingestionAddress: string;
  streamKey: string;
  privacyStatus: string;
  lifeCycleStatus: string;
  createdAt: string;
}

export interface SessionEntry {
  youtube?: ProviderTokens;
  instagram?: ProviderTokens;
  activeYouTubeBroadcast?: ActiveYouTubeBroadcast;
  expiresAt: number;
}

interface PendingStateEntry {
  provider: OAuthProvider;
  nonceHash: string;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

export function isProviderConfigured(provider: OAuthProvider): boolean {
  if (provider === 'youtube') {
    return Boolean(process.env['YOUTUBE_CLIENT_ID'] && process.env['YOUTUBE_CLIENT_SECRET']);
  }
  return Boolean(process.env['INSTAGRAM_CLIENT_ID'] && process.env['INSTAGRAM_CLIENT_SECRET']);
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(provider: OAuthProvider): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    provider,
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): OAuthProvider | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }
  return entry.provider;
}

export function getOrCreateSession(existingSessionId?: string): {
  sessionId: string;
  session: SessionEntry;
} {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  if (existingSessionId) {
    const existing = sessions.get(existingSessionId);
    if (existing && existing.expiresAt > now) {
      existing.expiresAt = now + SESSION_TTL_MS;
      return { sessionId: existingSessionId, session: existing };
    }
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  const sessionId = crypto.randomBytes(32).toString('hex');
  const session: SessionEntry = { expiresAt: now + SESSION_TTL_MS };
  sessions.set(sessionId, session);
  return { sessionId, session };
}

export function getSession(sessionId: string | undefined): SessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function disconnectProvider(
  sessionId: string | undefined,
  provider?: OAuthProvider,
): void {
  if (!sessionId) return;
  if (!provider) {
    sessions.delete(sessionId);
    return;
  }
  const entry = sessions.get(sessionId);
  if (!entry) return;
  if (provider === 'youtube') {
    delete entry.youtube;
    delete entry.activeYouTubeBroadcast;
  } else {
    delete entry.instagram;
  }
  if (!entry.youtube && !entry.instagram) {
    sessions.delete(sessionId);
  }
}

export function renderOAuthCallbackHtml(
  success: boolean,
  provider?: OAuthProvider,
  errorMessage?: string,
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: provider || null }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: provider || null,
        error: errorMessage || 'Authentication failed',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Account connected successfully. This window will close automatically.'
    : 'Authentication failed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>OAuth Callback</title></head>
  <body style="font-family: system-ui, sans-serif; background: #080604; color: #f6edda; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p style="padding: 16px 24px; border: 1px solid #2c251b; border-radius: 16px; background: #14100c;">${statusText}</p>
  </body>
</html>`;
}
