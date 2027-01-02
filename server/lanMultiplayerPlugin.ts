import type { Plugin } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';

type GenderDiv = 'male' | 'female';

interface Room {
  code: string;
  host: WebSocket;
  guest: WebSocket | null;
  hostName: string;
  guestName: string;
  team0Index: number;
  team0Division: GenderDiv;
  team1Index: number;
  team1Division: GenderDiv;
  pitchIndex: number;
  started: boolean;
  /** Localía alternada por partido: 0 = J1 Local, 1 = J2 Local (ventaja de uniforme!) */
  homeSide: 0 | 1;
  /** Marcador acumulado de partidos ganados en la serie [J1, J2] */
  seriesWins: [number, number];
  matchesPlayed: number;
}

function attachLanRelay(
  httpServer: NonNullable<Parameters<NonNullable<Plugin['configureServer']>>[0]['httpServer']>
) {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, Room>();
  const clientRoom = new Map<WebSocket, { code: string; role: 'host' | 'guest' }>();
  const matchQueue: Array<{
    ws: WebSocket;
    name: string;
    teamIndex: number;
    division: GenderDiv;
    pitchIndex: number;
  }> = [];

  const safeSend = (ws: WebSocket | null | undefined, payload: unknown) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const serializeRoom = (r: Room) => ({
    code: r.code,
    hostName: r.hostName,
    guestName: r.guestName,
    team0Index: r.team0Index,
    team0Division: r.team0Division,
    team1Index: r.team1Index,
    team1Division: r.team1Division,
    pitchIndex: r.pitchIndex,
    homeSide: r.homeSide,
    seriesWins: [r.seriesWins[0], r.seriesWins[1]],
    matchesPlayed: r.matchesPlayed,
  });

  const getOpenRooms = () =>
    Array.from(rooms.values())
      .filter((r) => !r.guest)
      .map(serializeRoom);

  const broadcastRooms = () => {
    const list = getOpenRooms();
    for (const client of wss.clients) {
      if (!clientRoom.has(client)) {
        safeSend(client, { type: 'rooms', rooms: list });
      }
    }
  };

  const syncRoomToBoth = (room: Room) => {
    const payload = { type: 'room_updated', room: serializeRoom(room) };
    safeSend(room.host, payload);
    safeSend(room.guest, payload);
  };

  const removeClient = (ws: WebSocket) => {
    const qIdx = matchQueue.findIndex((q) => q.ws === ws);
    if (qIdx >= 0) matchQueue.splice(qIdx, 1);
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

      if (type === 'quick_match') {
        removeClient(ws);
        const entry = {
          ws,
          name: String(msg.name || 'Jugador'),
          teamIndex: Number(msg.teamIndex ?? 0),
          division: (msg.division === 'female' ? 'female' : 'male') as GenderDiv,
          pitchIndex: Number(msg.pitchIndex ?? 0),
        };
        while (matchQueue.length > 0 && matchQueue[0].ws.readyState !== WebSocket.OPEN) {
          matchQueue.shift();
        }
        const rival = matchQueue.shift();
        if (rival && rival.ws !== ws) {
          let code = String(Math.floor(1000 + Math.random() * 9000));
          while (rooms.has(code)) code = String(Math.floor(1000 + Math.random() * 9000));
          const room: Room = {
            code,
            host: rival.ws,
            guest: ws,
            hostName: rival.name,
            guestName: entry.name,
            team0Index: rival.teamIndex,
            team0Division: rival.division,
            team1Index: entry.teamIndex,
            team1Division: entry.division,
            pitchIndex: rival.pitchIndex,
            started: false,
            homeSide: 0,
            seriesWins: [0, 0],
            matchesPlayed: 0,
          };
          rooms.set(code, room);
          clientRoom.set(rival.ws, { code, role: 'host' });
          clientRoom.set(ws, { code, role: 'guest' });
          const serialized = serializeRoom(room);
          safeSend(rival.ws, { type: 'room_created', code, room: serialized });
          safeSend(rival.ws, { type: 'guest_joined', guestName: room.guestName, room: serialized });
          safeSend(ws, { type: 'joined_room', room: serialized });
          broadcastRooms();
        } else {
          matchQueue.push(entry);
          safeSend(ws, { type: 'matchmaking_waiting' });
        }
        return;
      }

      if (type === 'cancel_matchmaking') {
        const qIdx = matchQueue.findIndex((q) => q.ws === ws);
        if (qIdx >= 0) matchQueue.splice(qIdx, 1);
        safeSend(ws, { type: 'matchmaking_cancelled' });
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
          team0Division: msg.team0Division === 'female' ? 'female' : 'male',
          team1Index: Number(msg.team1Index ?? 1),
          team1Division: msg.team1Division === 'female' ? 'female' : 'male',
          pitchIndex: Number(msg.pitchIndex ?? 0),
          started: false,
          homeSide: 0,
          seriesWins: [0, 0],
          matchesPlayed: 0,
        };
        rooms.set(code, room);
        clientRoom.set(ws, { code, role: 'host' });
        safeSend(ws, { type: 'room_created', code, room: serializeRoom(room) });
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
        safeSend(ws, { type: 'joined_room', room: serializeRoom(room) });
        safeSend(room.host, { type: 'guest_joined', guestName: room.guestName, room: serializeRoom(room) });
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

      // Actualización en tiempo real de selección de equipo, género (♂/♀) y cancha por J1 o J2!
      if (type === 'update_room') {
        if (info.role === 'host') {
          if (msg.team0Index !== undefined) room.team0Index = Number(msg.team0Index);
          if (msg.team0Division === 'male' || msg.team0Division === 'female') {
            room.team0Division = msg.team0Division;
          }
          if (msg.pitchIndex !== undefined) room.pitchIndex = Number(msg.pitchIndex);
        } else if (info.role === 'guest') {
          if (msg.team1Index !== undefined) room.team1Index = Number(msg.team1Index);
          if (msg.team1Division === 'male' || msg.team1Division === 'female') {
            room.team1Division = msg.team1Division;
          }
        }
        syncRoomToBoth(room);
        if (!room.guest) broadcastRooms();
        return;
      }

      if (info.role === 'host') {
        if (type === 'start_match') {
          if (msg.team0Index !== undefined) room.team0Index = Number(msg.team0Index);
          if (msg.team0Division === 'male' || msg.team0Division === 'female') {
            room.team0Division = msg.team0Division;
          }
          if (msg.team1Index !== undefined) room.team1Index = Number(msg.team1Index);
          if (msg.team1Division === 'male' || msg.team1Division === 'female') {
            room.team1Division = msg.team1Division;
          }
          if (msg.pitchIndex !== undefined) room.pitchIndex = Number(msg.pitchIndex);
          // Turnar la localidad automáticamente en cada partido siguiente!
          if (room.matchesPlayed > 0) {
            room.homeSide = room.homeSide === 0 ? 1 : 0;
          }
          room.started = true;
          const roomData = serializeRoom(room);
          safeSend(room.host, { type: 'room_updated', room: roomData });
          safeSend(room.guest, {
            type: 'start_match',
            room: roomData,
          });
        } else if (type === 'report_match_result') {
          const winner = msg.winner === 1 ? 1 : 0;
          room.seriesWins[winner] += 1;
          room.matchesPlayed += 1;
          syncRoomToBoth(room);
        } else if (type === 'return_to_lobby') {
          room.started = false;
          safeSend(room.guest, {
            type: 'return_to_lobby',
            room: serializeRoom(room),
          });
        } else if (type === 'state' || type === 'sfx') {
          safeSend(room.guest, msg);
        }
      } else if (info.role === 'guest') {
        if (type === 'input') {
          safeSend(room.host, msg);
        } else if (type === 'request_action') {
          // J2 puede pedir revancha o volver a elegir equipos al terminar el partido!
          safeSend(room.host, { type: 'guest_request', action: String(msg.action ?? '') });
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
        attachLanRelay(
          server.httpServer as NonNullable<
            Parameters<NonNullable<Plugin['configureServer']>>[0]['httpServer']
          >
        );
      }
    },
  };
}
