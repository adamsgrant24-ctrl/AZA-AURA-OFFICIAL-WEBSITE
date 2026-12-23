import type { WebSocket, WebSocketServer } from 'ws';

type PeerRole = 'host' | 'phone';

interface PhoneCamRoom {
  code: string;
  host: WebSocket | null;
  phone: WebSocket | null;
  createdAt: number;
  lastActivityAt: number;
}

const ROOM_CODE_RE = /^[A-Z0-9]{6}$/;
const MAX_ROOMS = 50;
const ROOM_TTL_MS = 20 * 60 * 1000;
const ALLOWED_RELAY_TYPES = new Set([
  'offer',
  'answer',
  'ice',
  'flip-camera',
  'phone-meta',
]);

function safeSend(ws: WebSocket | null, payload: Record<string, unknown>) {
  if (!ws || ws.readyState !== ws.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore closed socket race
  }
}

export function attachPhoneCamSignaling(wss: WebSocketServer) {
  const rooms = new Map<string, PhoneCamRoom>();

  const pruneRooms = () => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      const hostAlive = room.host && room.host.readyState === room.host.OPEN;
      const phoneAlive = room.phone && room.phone.readyState === room.phone.OPEN;
      if ((!hostAlive && !phoneAlive) || now - room.lastActivityAt > ROOM_TTL_MS) {
        if (hostAlive) room.host?.close();
        if (phoneAlive) room.phone?.close();
        rooms.delete(code);
      }
    }
  };

  const cleanupTimer = setInterval(pruneRooms, 60_000);
  cleanupTimer.unref?.();

  wss.on('connection', (ws: WebSocket) => {
    let joinedCode: string | null = null;
    let joinedRole: PeerRole | null = null;

    const leaveCurrentRoom = () => {
      if (!joinedCode || !joinedRole) return;
      const room = rooms.get(joinedCode);
      if (room) {
        if (joinedRole === 'host' && room.host === ws) {
          room.host = null;
          safeSend(room.phone, { type: 'peer-left', role: 'host' });
        } else if (joinedRole === 'phone' && room.phone === ws) {
          room.phone = null;
          safeSend(room.host, { type: 'peer-left', role: 'phone' });
        }
        room.lastActivityAt = Date.now();
        if (!room.host && !room.phone) {
          rooms.delete(joinedCode);
        }
      }
      joinedCode = null;
      joinedRole = null;
    };

    ws.on('message', (raw, isBinary) => {
      if (isBinary) return;

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      } catch {
        safeSend(ws, { type: 'error', error: 'Invalid signaling message.' });
        return;
      }

      const type = msg['type'];
      if (type === 'ping') {
        safeSend(ws, { type: 'pong' });
        return;
      }

      if (type === 'join') {
        const rawCode = typeof msg['code'] === 'string' ? msg['code'].trim().toUpperCase() : '';
        const role = msg['role'] === 'host' || msg['role'] === 'phone' ? msg['role'] : null;

        if (!ROOM_CODE_RE.test(rawCode) || !role) {
          safeSend(ws, { type: 'error', error: 'Invalid pairing code.' });
          return;
        }

        pruneRooms();
        leaveCurrentRoom();

        let room = rooms.get(rawCode);
        if (!room) {
          if (rooms.size >= MAX_ROOMS) {
            safeSend(ws, { type: 'error', error: 'Too many active camera links. Try again shortly.' });
            return;
          }
          room = {
            code: rawCode,
            host: null,
            phone: null,
            createdAt: Date.now(),
            lastActivityAt: Date.now(),
          };
          rooms.set(rawCode, room);
        }

        // Replace stale socket if same role reconnects
        const previous = role === 'host' ? room.host : room.phone;
        if (previous && previous !== ws) {
          try {
            previous.close();
          } catch {
            // ignore
          }
        }

        if (role === 'host') room.host = ws;
        else room.phone = ws;

        room.lastActivityAt = Date.now();
        joinedCode = rawCode;
        joinedRole = role;

        const otherRole: PeerRole = role === 'host' ? 'phone' : 'host';
        const otherSocket = role === 'host' ? room.phone : room.host;
        const peerPresent = Boolean(otherSocket && otherSocket.readyState === otherSocket.OPEN);

        safeSend(ws, {
          type: 'joined',
          code: rawCode,
          role,
          peerPresent,
        });

        if (peerPresent) {
          safeSend(otherSocket, { type: 'peer-joined', role });
        }
        return;
      }

      if (!joinedCode || !joinedRole) {
        safeSend(ws, { type: 'error', error: 'Join a pairing room first.' });
        return;
      }

      if (typeof type !== 'string' || !ALLOWED_RELAY_TYPES.has(type)) {
        safeSend(ws, { type: 'error', error: 'Unsupported signaling event.' });
        return;
      }

      const room = rooms.get(joinedCode);
      if (!room) return;
      room.lastActivityAt = Date.now();

      const target = joinedRole === 'host' ? room.phone : room.host;
      safeSend(target, {
        ...msg,
        from: joinedRole,
      });
    });

    ws.on('close', leaveCurrentRoom);
    ws.on('error', leaveCurrentRoom);
  });
}
