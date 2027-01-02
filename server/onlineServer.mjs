/**
 * Servidor Online Global + API REST MySQL para Super KO Soccer
 * Soporta:
 * - Auth con JWT + bcryptjs: POST /api/auth/register, POST /api/auth/login
 * - Guardado en la nube MySQL: GET /api/profile, PUT /api/profile/sync
 * - Tabla Mundial Online: GET /api/leaderboard
 * - Matchmaking Rápido Global + Salas de 4 dígitos por WebSocket
 *
 * Uso local:      npm run online:server
 * En Lightsail:   PORT=8091 pm2 start server/onlineServer.mjs --name soccer-online
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { WebSocketServer, WebSocket } from 'ws';
import { getDb, getDbStatus, initDatabase } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Cargar server/.env si existe (sin dependencias externas)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

const PORT = Number(process.env.PORT || 8091);
const JWT_SECRET = process.env.JWT_SECRET || 'super_ko_soccer_dev_secret_change_in_prod';

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512_000) reject(new Error('Body demasiado grande'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function verifyToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

async function handleApi(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  const url = (req.url || '').split('?')[0];

  if (url === '/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'super-ko-soccer-online',
      rooms: rooms.size,
      queue: matchQueue.length,
      clients: wss.clients.size,
      mysql: getDbStatus(),
    });
    return;
  }

  const db = getDb();
  if (url.startsWith('/api/') && !db) {
    sendJson(res, 503, {
      ok: false,
      error: 'Base de datos MySQL no conectada. Revisa DB_USER / DB_PASSWORD en server/.env.',
      mysql: getDbStatus(),
    });
    return;
  }

  try {
    // 1. REGISTRO DE CUENTA ONLINE
    if (url === '/api/auth/register' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const nickname = String(body.nickname || 'Jugador').trim().slice(0, 24) || 'Jugador';
      const initialProfile = body.profile && typeof body.profile === 'object' ? body.profile : null;

      if (!email || !email.includes('@') || password.length < 4) {
        sendJson(res, 400, { ok: false, error: 'Ingresa un correo válido y una contraseña de mínimo 4 caracteres.' });
        return;
      }

      const [existing] = await db.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
      if (Array.isArray(existing) && existing.length > 0) {
        sendJson(res, 409, { ok: false, error: 'Ese correo ya está registrado. Inicia sesión.' });
        return;
      }

      const hash = await bcrypt.hash(password, 10);
      const profileJson = initialProfile ? JSON.stringify(initialProfile) : null;
      const [ins] = await db.query(
        'INSERT INTO users (email, password_hash, nickname, coins, diamonds, profile_json) VALUES (?, ?, ?, ?, ?, ?)',
        [email, hash, nickname, Number(initialProfile?.coins ?? 50), Number(initialProfile?.diamonds ?? 0), profileJson]
      );
      const userId = ins.insertId;
      await db.query(
        'INSERT INTO clubs (user_id, club_name) VALUES (?, ?)',
        [userId, `${nickname.toUpperCase()} FC`.slice(0, 30)]
      );

      const token = jwt.sign({ userId, email, nickname }, JWT_SECRET, { expiresIn: '30d' });
      sendJson(res, 201, {
        ok: true,
        token,
        user: { id: userId, email, nickname, elo: 1000 },
        profile: initialProfile,
      });
      return;
    }

    // 2. INICIO DE SESIÓN ONLINE
    if (url === '/api/auth/login' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const [rows] = await db.query(
        'SELECT id, email, password_hash, nickname, logo_id, coins, diamonds, elo_rating, profile_json FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      const user = Array.isArray(rows) ? rows[0] : null;
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        sendJson(res, 401, { ok: false, error: 'Correo o contraseña incorrectos.' });
        return;
      }
      const token = jwt.sign({ userId: user.id, email: user.email, nickname: user.nickname }, JWT_SECRET, {
        expiresIn: '30d',
      });
      let profile = null;
      try {
        profile = user.profile_json ? JSON.parse(user.profile_json) : null;
      } catch {
        profile = null;
      }
      sendJson(res, 200, {
        ok: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          logoId: user.logo_id,
          elo: user.elo_rating,
        },
        profile,
      });
      return;
    }

    // 3. OBTENER PERFIL EN LA NUBE
    if (url === '/api/profile' && req.method === 'GET') {
      const auth = verifyToken(req);
      if (!auth) {
        sendJson(res, 401, { ok: false, error: 'Sesión expirada. Vuelve a iniciar sesión.' });
        return;
      }
      const [rows] = await db.query(
        'SELECT id, email, nickname, logo_id, coins, diamonds, elo_rating, profile_json FROM users WHERE id = ? LIMIT 1',
        [auth.userId]
      );
      const user = Array.isArray(rows) ? rows[0] : null;
      if (!user) {
        sendJson(res, 404, { ok: false, error: 'Usuario no encontrado.' });
        return;
      }
      let profile = null;
      try {
        profile = user.profile_json ? JSON.parse(user.profile_json) : null;
      } catch {
        profile = null;
      }
      sendJson(res, 200, {
        ok: true,
        user: { id: user.id, email: user.email, nickname: user.nickname, logoId: user.logo_id, elo: user.elo_rating },
        profile,
      });
      return;
    }

    // 4. SINCRONIZAR PERFIL COMPLETO + CLUB + ALINEACIÓN EN MYSQL
    if (url === '/api/profile/sync' && req.method === 'PUT') {
      const auth = verifyToken(req);
      if (!auth) {
        sendJson(res, 401, { ok: false, error: 'No autorizado.' });
        return;
      }
      const body = await readJsonBody(req);
      const p = body.profile;
      if (!p || typeof p !== 'object') {
        sendJson(res, 400, { ok: false, error: 'Perfil inválido.' });
        return;
      }
      const nickname = String(p.nickname || 'Jugador').slice(0, 32);
      const logoId = String(p.logoId || 'lion').slice(0, 32);
      const stats = p.stats || {};
      const elo =
        1000 +
        Number(stats.onlineMatchesWon || 0) * 25 +
        Number(stats.matchesWon || 0) * 5 +
        Number(stats.cupsWon || 0) * 40;

      await db.query(
        `UPDATE users
         SET nickname = ?, logo_id = ?, coins = ?, diamonds = ?, elo_rating = ?,
             matches_played = ?, matches_won = ?, online_matches_played = ?, online_matches_won = ?,
             cups_won = ?, total_goals = ?, total_kos = ?, profile_json = ?
         WHERE id = ?`,
        [
          nickname,
          logoId,
          Number(p.coins || 0),
          Number(p.diamonds || 0),
          elo,
          Number(stats.matchesPlayed || 0),
          Number(stats.matchesWon || 0),
          Number(stats.onlineMatchesPlayed || 0),
          Number(stats.onlineMatchesWon || 0),
          Number(stats.cupsWon || 0),
          Number(stats.totalGoals || 0),
          Number(stats.totalKOs || 0),
          JSON.stringify(p),
          auth.userId,
        ]
      );

      const ck = p.customKit || {};
      const eq = p.equipped || {};
      await db.query(
        `INSERT INTO clubs (user_id, club_name, jersey_primary, shorts_color, gender_division, avatar_skin, avatar_aura, avatar_hair, avatar_beard, avatar_accessory, equipped_supershot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           club_name = VALUES(club_name),
           jersey_primary = VALUES(jersey_primary),
           shorts_color = VALUES(shorts_color),
           gender_division = VALUES(gender_division),
           avatar_skin = VALUES(avatar_skin),
           avatar_aura = VALUES(avatar_aura),
           avatar_hair = VALUES(avatar_hair),
           avatar_beard = VALUES(avatar_beard),
           avatar_accessory = VALUES(avatar_accessory),
           equipped_supershot = VALUES(equipped_supershot)`,
        [
          auth.userId,
          String(ck.teamName || `${nickname} FC`).slice(0, 32),
          String(ck.jerseyPrimary || '#facc15').slice(0, 16),
          String(ck.shortsColor || '#2563eb').slice(0, 16),
          p.avatar?.gender === 'female' ? 'female' : 'male',
          String(eq.skin || 'skin_8bit').slice(0, 32),
          String(eq.aura || 'aura_none').slice(0, 32),
          String(eq.hair || 'hair_default').slice(0, 32),
          String(eq.beard || 'beard_none').slice(0, 32),
          String(eq.accessory || 'acc_default').slice(0, 32),
          String(eq.supershot || 'shot_default').slice(0, 32),
        ]
      );

      sendJson(res, 200, { ok: true, elo });
      return;
    }

    // 5. TABLA MUNDIAL DE POSICIONES (TOP 50)
    if (url === '/api/leaderboard' && req.method === 'GET') {
      const [rows] = await db.query(
        `SELECT u.id, u.nickname, u.logo_id, u.elo_rating, u.online_matches_won, u.cups_won, u.total_goals,
                COALESCE(c.club_name, u.nickname) AS club_name
         FROM users u
         LEFT JOIN clubs c ON c.user_id = u.id
         ORDER BY u.elo_rating DESC, u.online_matches_won DESC
         LIMIT 50`
      );
      sendJson(res, 200, { ok: true, leaderboard: rows });
      return;
    }
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Error interno del servidor' });
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Super KO Soccer Online WebSocket + MySQL API Server OK');
}

const server = http.createServer((req, res) => {
  void handleApi(req, res);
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

    if (type === 'quick_match') {
      removeClient(ws);
      const entry = {
        ws,
        name: String(msg.name || 'Jugador'),
        teamIndex: Number(msg.teamIndex ?? 0),
        division: msg.division === 'female' ? 'female' : 'male',
        pitchIndex: Number(msg.pitchIndex ?? 0),
      };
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

void initDatabase().finally(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Super KO Soccer Online] API + WebSocket en http://0.0.0.0:${PORT}`);
  });
});
