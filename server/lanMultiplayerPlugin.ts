import type { Plugin } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';

interface Room {
  code: string;
  host: WebSocket;
  guest: WebSocket | null;
  hostName: string;
  guestName: string;
  team0Index: number;
  team1Index: number;
  pitchIndex: number;
  started: boolean;
}

function attachLanRelay(httpServer: NonNullable<Parameters<NonNullable<Plugin['configureServer']>>[0]['httpServer']>) {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, Room>();
  const clientRoom = new Map<WebSocket, { code: string; role: 'host' | 'guest' }>();

  const safeSend = (ws: WebSocket | null | undefined, payload: unknown) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const getOpenRooms = () =>
    Array.from(rooms.values())
      .filter((r) => !r.guest)
      .map((r) => ({
        code: r.code,
        hostName: r.hostName,
        team0Index: r.team0Index,
        team1Index: r.team1Index,
        pitchIndex: r.pitchIndex,
      }));

  const broadcastRooms = () => {
    const list = getOpenRooms();
    for (const client of wss.clients) {
      if (!clientRoom.has(client)) {
        safeSend(client, { type: 'rooms', rooms: list });
      }
    }
  };

  const removeClient = (ws: WebSocket) => {
    const info = clientRoom.get(ws);
    if (!info) return;
    clientRoom.delete(ws);
    const room = rooms.get(info.code);
    if (!room) return;
    if (info.role === 'host') {
      if (room.guest) {
        clientRoom.delete(room.guest);
        safeSend(room.guest, { type: 'peer_left', reason: 'El anfitrión cerró la sala' });
      }
      rooms.delete(info.code);
    } else if (room.guest === ws) {
      room.guest = null;
      room.guestName = '';
      room.started = false;
      safeSend(room.host, { type: 'peer_left', reason: 'Jugador 2 se desconectó' });
    }
    broadcastRooms();
  };

  httpServer.on('upgrade', (req, socket, head) => {
    const url = req.url ?? '';
    if (!url.startsWith('/ws')) return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    safeSend(ws, { type: 'rooms', rooms: getOpenRooms() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type ?? '');
      if (type === 'list_rooms') {
        safeSend(ws, { type: 'rooms', rooms: getOpenRooms() });
        return;
      }

      if (type === 'create_room') {
        removeClient(ws);
        let code = String(Math.floor(1000 + Math.random() * 9000));
        while (rooms.has(code)) {
          code = String(Math.floor(1000 + Math.random() * 9000));
        }
        const room: Room = {
          code,
          host: ws,
          guest: null,
          hostName: String(msg.hostName || 'Jugador 1'),
          guestName: '',
          team0Index: Number(msg.team0Index ?? 0),
          team1Index: Number(msg.team1Index ?? 1),
          pitchIndex: Number(msg.pitchIndex ?? 0),
          started: false,
        };
        rooms.set(code, room);
        clientRoom.set(ws, { code, role: 'host' });
        safeSend(ws, { type: 'room_created', code });
        broadcastRooms();
        return;
      }

      if (type === 'join_room') {
        const code = String(msg.code ?? '').trim();
        const room = rooms.get(code);
        if (!room) {
          safeSend(ws, { type: 'error', message: `No existe la sala ${code}` });
          return;
        }
        if (room.guest) {
          safeSend(ws, { type: 'error', message: 'La sala ya está llena (2/2)' });
          return;
        }
        removeClient(ws);
        room.guest = ws;
        room.guestName = String(msg.guestName || 'Jugador 2');
        clientRoom.set(ws, { code, role: 'guest' });
        safeSend(ws, {
          type: 'joined_room',
          code,
          hostName: room.hostName,
          team0Index: room.team0Index,
          team1Index: room.team1Index,
          pitchIndex: room.pitchIndex,
        });
        safeSend(room.host, {
          type: 'guest_joined',
          guestName: room.guestName,
        });
        broadcastRooms();
        return;
      }

      if (type === 'leave_room') {
        removeClient(ws);
        return;
      }

      const info = clientRoom.get(ws);
      if (!info) return;
      const room = rooms.get(info.code);
      if (!room) return;

      if (info.role === 'host') {
        if (type === 'start_match') {
          room.team0Index = Number(msg.team0Index ?? room.team0Index);
          room.team1Index = Number(msg.team1Index ?? room.team1Index);
          room.pitchIndex = Number(msg.pitchIndex ?? room.pitchIndex);
          room.started = true;
          safeSend(room.guest, {
            type: 'start_match',
            team0Index: room.team0Index,
            team1Index: room.team1Index,
            pitchIndex: room.pitchIndex,
          });
        } else if (type === 'state' || type === 'sfx') {
          safeSend(room.guest, msg);
        }
      } else if (info.role === 'guest') {
        if (type === 'input') {
          safeSend(room.host, msg);
        }
      }
    });

    ws.on('close', () => removeClient(ws));
    ws.on('error', () => removeClient(ws));
  });
}

export function lanMultiplayerPlugin(): Plugin {
  return {
    name: 'super-ko-lan-multiplayer',
    configureServer(server) {
      if (server.httpServer) {
        attachLanRelay(server.httpServer);
      }
    },
    configurePreviewServer(server) {
      if (server.httpServer) {
        attachLanRelay(server.httpServer as NonNullable<Parameters<NonNullable<Plugin['configureServer']>>[0]['httpServer']>);
      }
    },
  };
}
