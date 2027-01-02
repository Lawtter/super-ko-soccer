/**
 * Servidor WebSocket Online Global para Super KO Soccer
 * Soporta:
 * - Matchmaking Rápido Global (emparejamiento automático 1v1 en segundos)
 * - Salas privadas / públicas con código de 4 dígitos
 * - Preparación de 30s con botón Listo (hostReady / guestReady)
 * - Relay en tiempo real de estado (60Hz) e inputs de Jugador 2
 * - Heartbeat para limpiar desconexiones móviles (4G/5G/Wi-Fi)
 *
 * Uso local:      node server/onlineServer.mjs
 * En Lightsail:   PORT=8091 pm2 start server/onlineServer.mjs --name soccer-online
 * Nginx proxy:    location /soccer-ws { proxy_pass http://127.0.0.1:8091; ... }
 */
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 8091);

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'super-ko-soccer-online',
        rooms: rooms.size,
        queue: matchQueue.length,
        clients: wss.clients.size,
      })
    );
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Super KO Soccer Online WebSocket Server OK');
});

const wss = new WebSocketServer({ server });
const rooms = new Map();
const clientRoom = new Map();
const matchQueue = []; // Array<{ ws, name, teamIndex, division, pitchIndex }>

const safeSend = (ws, payload) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
};

const serializeRoom = (r) => ({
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
  hostReady: Boolean(r.hostReady),
  guestReady: Boolean(r.guestReady),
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

const syncRoomToBoth = (room) => {
  const payload = { type: 'room_updated', room: serializeRoom(room) };
  safeSend(room.host, payload);
  safeSend(room.guest, payload);
};

const removeFromQueue = (ws) => {
  const idx = matchQueue.findIndex((q) => q.ws === ws);
  if (idx >= 0) matchQueue.splice(idx, 1);
};

const removeClient = (ws) => {
  removeFromQueue(ws);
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
    room.guestReady = false;
    room.started = false;
    safeSend(room.host, { type: 'peer_left', reason: 'Jugador 2 se desconectó' });
  }
  broadcastRooms();
};

const genCode = () => {
  let code = String(Math.floor(1000 + Math.random() * 9000));
  while (rooms.has(code)) code = String(Math.floor(1000 + Math.random() * 9000));
  return code;
};

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  safeSend(ws, { type: 'rooms', rooms: getOpenRooms(), onlineCount: wss.clients.size });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    const type = String(msg.type ?? '');
    if (type === 'list_rooms') {
      safeSend(ws, { type: 'rooms', rooms: getOpenRooms(), onlineCount: wss.clients.size });
      return;
    }

    // --- MATCHMAKING RÁPIDO GLOBAL (1 clic) ---
    if (type === 'quick_match') {
      removeClient(ws);
      const entry = {
        ws,
        name: String(msg.name || 'Jugador'),
        teamIndex: Number(msg.teamIndex ?? 0),
        division: msg.division === 'female' ? 'female' : 'male',
        pitchIndex: Number(msg.pitchIndex ?? 0),
      };
      // Buscar rival esperando en la cola
      while (matchQueue.length > 0 && matchQueue[0].ws.readyState !== WebSocket.OPEN) {
        matchQueue.shift();
      }
      const rival = matchQueue.shift();
      if (rival && rival.ws !== ws) {
        const code = genCode();
        const room = {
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
          hostReady: false,
          guestReady: false,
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
        safeSend(ws, { type: 'matchmaking_waiting', queueSize: matchQueue.length });
      }
      return;
    }

    if (type === 'cancel_matchmaking') {
      removeFromQueue(ws);
      safeSend(ws, { type: 'matchmaking_cancelled' });
      return;
    }

    if (type === 'create_room') {
      removeClient(ws);
      const code = genCode();
      const room = {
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
        hostReady: false,
        guestReady: false,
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
      room.guestReady = false;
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

    if (type === 'update_room') {
      if (info.role === 'host') {
        if (msg.team0Index !== undefined) room.team0Index = Number(msg.team0Index);
        if (msg.team0Division === 'male' || msg.team0Division === 'female') room.team0Division = msg.team0Division;
        if (msg.pitchIndex !== undefined) room.pitchIndex = Number(msg.pitchIndex);
        if (typeof msg.hostReady === 'boolean') room.hostReady = msg.hostReady;
      } else if (info.role === 'guest') {
        if (msg.team1Index !== undefined) room.team1Index = Number(msg.team1Index);
        if (msg.team1Division === 'male' || msg.team1Division === 'female') room.team1Division = msg.team1Division;
        if (typeof msg.guestReady === 'boolean') room.guestReady = msg.guestReady;
      }
      syncRoomToBoth(room);
      if (!room.guest) broadcastRooms();
      return;
    }

    if (info.role === 'host') {
      if (type === 'start_match') {
        if (msg.team0Index !== undefined) room.team0Index = Number(msg.team0Index);
        if (msg.team0Division === 'male' || msg.team0Division === 'female') room.team0Division = msg.team0Division;
        if (msg.team1Index !== undefined) room.team1Index = Number(msg.team1Index);
        if (msg.team1Division === 'male' || msg.team1Division === 'female') room.team1Division = msg.team1Division;
        if (msg.pitchIndex !== undefined) room.pitchIndex = Number(msg.pitchIndex);
        if (room.matchesPlayed > 0) room.homeSide = room.homeSide === 0 ? 1 : 0;
        room.started = true;
        room.hostReady = false;
        room.guestReady = false;
        const roomData = serializeRoom(room);
        safeSend(room.host, { type: 'room_updated', room: roomData });
        safeSend(room.guest, { type: 'start_match', room: roomData });
      } else if (type === 'report_match_result') {
        const winner = msg.winner === 1 ? 1 : 0;
        room.seriesWins[winner] += 1;
        room.matchesPlayed += 1;
        syncRoomToBoth(room);
      } else if (type === 'return_to_lobby') {
        room.started = false;
        room.hostReady = false;
        room.guestReady = false;
        safeSend(room.guest, { type: 'return_to_lobby', room: serializeRoom(room) });
      } else if (type === 'state' || type === 'sfx') {
        safeSend(room.guest, msg);
      }
    } else if (info.role === 'guest') {
      if (type === 'input') {
        safeSend(room.host, msg);
      } else if (type === 'request_action') {
        safeSend(room.host, { type: 'guest_request', action: String(msg.action ?? '') });
      }
    }
  });

  ws.on('close', () => removeClient(ws));
  ws.on('error', () => removeClient(ws));
});

// Heartbeat cada 25s para limpiar clientes caídos
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      removeClient(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Super KO Soccer Online] WebSocket escuchando en ws://0.0.0.0:${PORT}`);
});
