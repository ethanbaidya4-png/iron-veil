'use strict';

// IRON VEIL 8.1.5 — authenticated, persistent-account 5v5 prototype match server.
// Public-host prototype: use HTTPS/WSS, a persistent DATA_DIR volume and operational security.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8787);
const rooms = new Map();
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const STORE_FILE = path.join(DATA_DIR, 'accounts.json');
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const authAttempts = new Map();
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PLAYERS = 10;
const MATCH_SECONDS = 360;
const QUEUE_FILL_MS = 25000;
const SCORE_LIMIT = 35;
const STATIC_COVER = [
  { x: -12, z: -7, hx: 3, hz: 1.3, h: 2.65 }, { x: 11, z: -12, hx: 1.3, hz: 3, h: 2.65 },
  { x: 13, z: 10, hx: 3, hz: 1.3, h: 2.65 }, { x: -13, z: 14, hx: 1.3, hz: 3, h: 2.65 },
  { x: -4, z: -18, hx: 4, hz: 1.2, h: 2.2 }, { x: 5, z: 12, hx: 3.5, hz: 1.2, h: 2.2 },
  { x: 21, z: -2, hx: 2.5, hz: 4, h: 4.8 }, { x: -22, z: 0, hx: 2.5, hz: 4, h: 4.8 },
  { x: -8, z: 3, hx: .7, hz: .7, h: 1.3 }, { x: 8, z: -3, hx: .7, hz: .7, h: 1.3 },
  { x: 19, z: 14, hx: .7, hz: .7, h: 1.3 }, { x: -19, z: -13, hx: .7, hz: .7, h: 1.3 }
];
const WEAPONS = {
  assault: { damage: 34, rate: 115, range: 62, mag: 30, reload: 1450 },
  smg: { damage: 23, rate: 82, range: 43, mag: 40, reload: 1250 },
  marksman: { damage: 76, rate: 410, range: 90, mag: 12, reload: 1800 }
};
const MAPS = new Set(['dust', 'harbor', 'whiteout', 'foundry', 'citadel', 'metroplex']);
const MODES = new Set(['tdm', 'domination']);
const OBJECTIVES = [
  { id: 'A', x: -14, z: 0, team: null, scoreAt: 0 },
  { id: 'B', x: 0, z: 0, team: null, scoreAt: 0 },
  { id: 'C', x: 14, z: 0, team: null, scoreAt: 0 }
];
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream'
};

const db = loadStore();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) { handleApi(req, res, url); return; }
  if (url.pathname === '/health') {
    const activeRooms = [...rooms.values()].map(r => ({ code: r.code, players: r.players.size, status: r.status, mode: r.mode, map: r.map, ranked: r.ranked }));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, version: '8.1.5-prototype', capacity: MAX_PLAYERS, accounts: Object.keys(db.accounts).length, rooms: activeRooms }));
    return;
  }
  let requested;
  try { requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname); }
  catch { res.writeHead(400); res.end('Bad request'); return; }
  const file = path.resolve(ROOT, `.${requested}`);
  const privateDataRoot = path.resolve(DATA_DIR);
  if (!file.startsWith(ROOT + path.sep) || file === STORE_FILE || file.startsWith(privateDataRoot + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
});


function loadStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_FILE)) return { accounts: {}, sessions: {} };
  const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || typeof parsed.accounts !== 'object' || typeof parsed.sessions !== 'object') {
    throw new Error(`Account store at ${STORE_FILE} has an invalid structure; refusing to start rather than overwrite it.`);
  }
  return { accounts: parsed.accounts, sessions: parsed.sessions };
}
function persistStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, STORE_FILE);
}
function sha256(value) { return crypto.createHash('sha256').update(String(value)).digest('hex'); }
function accountById(id) { return Object.values(db.accounts).find(a => a.id === id) || null; }
function rankName(points) {
  const steps = [[0,'BRONZE I'],[100,'BRONZE II'],[250,'SILVER I'],[450,'SILVER II'],[700,'GOLD I'],[1000,'GOLD II'],[1400,'PLATINUM'],[1800,'ELITE']];
  let name = steps[0][1]; for (const [min, label] of steps) if ((Number(points) || 0) >= min) name = label; return name;
}
function publicAccount(a) {
  return { id:a.id, username:a.username, callsign:a.callsign, xp:a.xp, rankPoints:a.rankPoints, rank:rankName(a.rankPoints), matches:a.matches, wins:a.wins, kills:a.kills, deaths:a.deaths, createdAt:a.createdAt };
}
function resolveToken(token) {
  if (!token || typeof token !== 'string' || token.length < 30 || token.length > 160) return null;
  const key = sha256(token), session = db.sessions[key];
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { delete db.sessions[key]; persistStore(); return null; }
  return accountById(session.userId);
}
function createSession(account) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.sessions[sha256(token)] = { userId:account.id, expiresAt:Date.now() + SESSION_MS };
  persistStore(); return token;
}
function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer' });
  res.end(JSON.stringify(payload));
}
function readJson(req, maxBytes = 8192) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > maxBytes) { reject(new Error('Request too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function authLimit(req, res, key) {
  const ip = String(req.socket.remoteAddress || 'unknown');
  const now = Date.now(), id = `${ip}:${key}`, prior = authAttempts.get(id) || { count:0, start:now };
  if (now - prior.start > 10 * 60 * 1000) { prior.count = 0; prior.start = now; }
  prior.count++; authAttempts.set(id, prior);
  if (prior.count > 24) { sendJson(res, 429, { ok:false, error:'Too many attempts. Try again in a few minutes.' }); return false; }
  return true;
}
async function handleApi(req, res, url) {
  try {
    if (url.pathname === '/api/register' && req.method === 'POST') {
      if (!authLimit(req, res, 'register')) return;
      const body = await readJson(req);
      const username = String(body.username || '').trim();
      const key = username.toLowerCase();
      const password = String(body.password || '');
      const callsign = safeText(body.callsign || username, username, 16);
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return sendJson(res, 400, { ok:false, error:'Username must be 3–16 letters, numbers or underscores.' });
      if (password.length < 8 || password.length > 72) return sendJson(res, 400, { ok:false, error:'Password must be 8–72 characters.' });
      if (db.accounts[key]) return sendJson(res, 409, { ok:false, error:'That username is already registered.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.scryptSync(password, salt, 64).toString('hex');
      const account = { id:crypto.randomBytes(12).toString('hex'), username, callsign, salt, hash, createdAt:Date.now(), xp:0, rankPoints:0, matches:0, wins:0, kills:0, deaths:0 };
      db.accounts[key] = account; const token = createSession(account);
      return sendJson(res, 201, { ok:true, token, account:publicAccount(account) });
    }
    if (url.pathname === '/api/login' && req.method === 'POST') {
      if (!authLimit(req, res, 'login')) return;
      const body = await readJson(req);
      const key = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const account = db.accounts[key];
      if (!account || password.length > 72) return sendJson(res, 401, { ok:false, error:'Invalid username or password.' });
      const candidate = crypto.scryptSync(password, account.salt, 64);
      const expected = Buffer.from(account.hash, 'hex');
      if (candidate.length !== expected.length || !crypto.timingSafeEqual(candidate, expected)) return sendJson(res, 401, { ok:false, error:'Invalid username or password.' });
      const token = createSession(account);
      return sendJson(res, 200, { ok:true, token, account:publicAccount(account) });
    }
    const bearer = String(req.headers.authorization || '').match(/^Bearer (.+)$/i);
    const account = resolveToken(bearer?.[1]);
    if (url.pathname === '/api/me' && req.method === 'GET') {
      if (!account) return sendJson(res, 401, { ok:false, error:'Sign in to access your operator profile.' });
      return sendJson(res, 200, { ok:true, account:publicAccount(account) });
    }
    if (url.pathname === '/api/profile' && req.method === 'PATCH') {
      if (!account) return sendJson(res, 401, { ok:false, error:'Sign in again.' });
      const body = await readJson(req);
      const callsign = safeText(body.callsign, account.callsign, 16);
      if (callsign.length < 2) return sendJson(res, 400, { ok:false, error:'Callsign must contain at least 2 characters.' });
      account.callsign = callsign; persistStore();
      return sendJson(res, 200, { ok:true, account:publicAccount(account) });
    }
    if (url.pathname === '/api/logout' && req.method === 'POST') {
      if (bearer?.[1]) { delete db.sessions[sha256(bearer[1])]; persistStore(); }
      return sendJson(res, 200, { ok:true });
    }
    if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
      const top = Object.values(db.accounts).sort((a,b) => b.rankPoints-a.rankPoints || b.xp-a.xp).slice(0,25).map((a,i)=>({ place:i+1, callsign:a.callsign, rank:rankName(a.rankPoints), rankPoints:a.rankPoints, wins:a.wins }));
      return sendJson(res, 200, { ok:true, leaderboard:top });
    }
    return sendJson(res, 404, { ok:false, error:'API endpoint not found.' });
  } catch (error) {
    if (!res.headersSent && !res.destroyed) sendJson(res, 400, { ok:false, error:error.message || 'Invalid request.' });
  }
}
function applyMatchResults(room, winner) {
  let changed = false;
  for (const peer of room.players.values()) {
    const account = accountById(peer.userId); if (!account) continue;
    const won = winner === peer.team, draw = winner === 'DRAW';
    account.matches += 1; if (won) account.wins += 1;
    account.kills += peer.kills; account.deaths += peer.deaths;
    const xpDelta = (won ? 180 : draw ? 100 : 70) + peer.kills * 8;
    account.xp += xpDelta;
    let rankDelta = 0;
    if (room.ranked) { rankDelta = (won ? 24 : draw ? 4 : -12) + Math.min(10, peer.kills * 2); account.rankPoints = Math.max(0, account.rankPoints + rankDelta); }
    changed = true;
    send(peer, { type:'account-update', account:publicAccount(account), xpDelta, rankDelta, ranked:room.ranked });
  }
  if (changed) persistStore();
}

function wsFrame(opcode, data = Buffer.alloc(0)) {
  const body = Buffer.isBuffer(data) ? data : Buffer.from(data);
  let head;
  if (body.length < 126) head = Buffer.from([0x80 | opcode, body.length]);
  else if (body.length <= 0xffff) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(body.length, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(body.length), 2); }
  return Buffer.concat([head, body]);
}
function send(peer, data) {
  if (!peer || peer.closed || peer.socket.destroyed || !peer.socket.writable) return;
  const payload = Buffer.from(JSON.stringify(data));
  if (payload.length <= 16384) peer.socket.write(wsFrame(1, payload));
}
function broadcast(room, data, except = null) {
  for (const p of room.players.values()) if (p !== except) send(p, data);
}
function safeText(value, fallback, max = 12) {
  return String(value || fallback).replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, max) || fallback;
}
function safeNumber(value, fallback = 0, min = -30, max = 30) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function countTeam(room, team) { return [...room.players.values()].filter(p => p.team === team).length; }
function spawnFor(team, index = 0) {
  const lanes = [-22, -15, -8, 8, 22];
  return team === 'BLUE' ? { x: -26, z: lanes[index % lanes.length], yaw: -Math.PI / 2 } : { x: 26, z: lanes[index % lanes.length], yaw: Math.PI / 2 };
}
function makeRoom(code, map, mode, ranked = false, quick = false, ratingCenter = 0) {
  return {
    code, map: MAPS.has(map) ? map : 'dust', mode: MODES.has(mode) ? mode : 'tdm', ranked: !!ranked, quick: !!quick, ratingCenter: Number(ratingCenter)||0, createdAt: Date.now(),
    players: new Map(), status: 'waiting', countdownAt: 0, startedAt: 0, endsAt: 0,
    scores: { BLUE: 0, RED: 0 }, objectives: OBJECTIVES.map(o => ({ ...o })),
    lastStateAt: 0, endedAt: 0
  };
}
function publicPlayer(p) {
  return { id: p.id, name: p.name, team: p.team, x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, health: p.health, alive: p.alive, ready: p.ready, kills: p.kills, deaths: p.deaths, weapon: p.weapon };
}
function matchSnapshot(room) {
  return {
    code: room.code, map: room.map, mode: room.mode, ranked: room.ranked, status: room.status,
    scores: room.scores, remaining: room.status === 'playing' ? Math.max(0, Math.ceil((room.endsAt - Date.now()) / 1000)) : MATCH_SECONDS,
    players: [...room.players.values()].map(publicPlayer),
    objectives: room.objectives.map(o => ({ id: o.id, x: o.x, z: o.z, team: o.team }))
  };
}
function assignTeam(room) { return countTeam(room, 'BLUE') <= countTeam(room, 'RED') ? 'BLUE' : 'RED'; }
function announceMatch(room) { broadcast(room, { type: 'match-state', match: matchSnapshot(room) }); }
function startCountdown(room) {
  if (room.status !== 'waiting' || room.players.size < 2) return;
  // Quick queues get a short fill window for a true 5v5; private lobbies can start at 2.
  if (room.quick && room.players.size < MAX_PLAYERS && Date.now() - room.createdAt < QUEUE_FILL_MS) return;
  room.status = 'countdown'; room.countdownAt = Date.now() + 8000;
  broadcast(room, { type: 'match-countdown', seconds: 8, match: matchSnapshot(room) });
}
function startMatch(room) {
  if (room.status === 'playing' || room.status === 'ended') return;
  room.status = 'playing'; room.startedAt = Date.now(); room.endsAt = room.startedAt + MATCH_SECONDS * 1000;
  room.scores = { BLUE: 0, RED: 0 };
  room.objectives = OBJECTIVES.map(o => ({ ...o, team: null, scoreAt: Date.now() + 1500 }));
  let blue = 0, red = 0;
  for (const p of room.players.values()) {
    const idx = p.team === 'BLUE' ? blue++ : red++;
    const s = spawnFor(p.team, idx);
    Object.assign(p, s, { health: 100, alive: true, deaths: 0, kills: 0, ammo: WEAPONS[p.weapon].mag, reserve: WEAPONS[p.weapon].mag * 4, reloadingUntil: 0 });
  }
  broadcast(room, { type: 'match-start', match: matchSnapshot(room) });
  for (const p of room.players.values()) send(p, { type: 'spawn', ...publicPlayer(p) });
}
function endMatch(room, reason) {
  if (room.status !== 'playing') return;
  room.status = 'ended'; room.endedAt = Date.now();
  const winner = room.scores.BLUE === room.scores.RED ? 'DRAW' : room.scores.BLUE > room.scores.RED ? 'BLUE' : 'RED';
  broadcast(room, { type: 'match-end', winner, reason, match: matchSnapshot(room) });
  applyMatchResults(room, winner);
}
function mapCover(room) {
  const blockers = [...STATIC_COVER];
  if (room.map === 'harbor') blockers.push(
    { x: -8, z: 17, hx: 3.5, hz: 1.4, h: 2.6 }, { x: 9, z: -1, hx: 3, hz: 1.4, h: 2.5 }, { x: 0, z: 9, hx: 2.5, hz: 1.25, h: 2.2 },
    {x:-17,z:-2,hx:3.5,hz:1.4,h:2.5},{x:16,z:19,hx:3.5,hz:1.4,h:2.6},{x:0,z:-24,hx:4,hz:1.4,h:2.4}
  );
  if (room.map === 'whiteout') blockers.push(
    { x: -12, z: -4, hx: 3.5, hz: 3.5, h: 2.4 }, { x: 13, z: 6, hx: 4, hz: 3, h: 2.9 }, { x: 0, z: -18, hx: 4.5, hz: 2, h: 2.4 },
    {x:-21,z:18,hx:3.5,hz:2,h:2.3},{x:21,z:-14,hx:3.5,hz:2,h:2.3},{x:0,z:3,hx:2.5,hz:2.5,h:2.1}
  );
  if (room.map === 'foundry') blockers.push(
    {x:-13,z:-7,hx:2.5,hz:4,h:4},{x:13,z:7,hx:2.5,hz:4,h:4},{x:0,z:-17,hx:6,hz:1.5,h:2.3},{x:0,z:17,hx:6,hz:1.5,h:2.3},
    {x:-21,z:5,hx:3.5,hz:1.5,h:2.2},{x:21,z:-5,hx:3.5,hz:1.5,h:2.2},{x:0,z:0,hx:2,hz:2,h:2.1}
  );
  if (room.map === 'dust') blockers.push(
    {x:-20,z:-10,hx:3.5,hz:1.5,h:2.1},{x:19,z:10,hx:3.5,hz:1.5,h:2.1},{x:0,z:24,hx:5,hz:1.2,h:2.2}
  );
  return blockers;
}
function movementBlocked(room, x, z) {
  return mapCover(room).some(b => Math.abs(x - b.x) < b.hx + .48 && Math.abs(z - b.z) < b.hz + .48);
}
function segmentBlocked(room, origin, dir, distance, lineHeight) {
  const hlen = Math.hypot(dir.x, dir.z) || 1;
  const dx = dir.x / hlen, dz = dir.z / hlen;
  const blockers = mapCover(room);
  for (const b of blockers) {
    if (b.h < lineHeight) continue;
    let lo = 0, hi = distance;
    for (const [o, d, min, max] of [[origin.x, dx, b.x - b.hx, b.x + b.hx], [origin.z, dz, b.z - b.hz, b.z + b.hz]]) {
      if (Math.abs(d) < 1e-8) { if (o < min || o > max) { lo = Infinity; break; } }
      else { let a = (min - o) / d, c = (max - o) / d; if (a > c) [a, c] = [c, a]; lo = Math.max(lo, a); hi = Math.min(hi, c); if (lo > hi) break; }
    }
    if (lo > .35 && lo < distance - .45 && lo <= hi) return true;
  }
  return false;
}
function lineHit(room, shooter, target, range) {
  // Server validates a 3D shot ray against server-held player positions.
  const cp = Math.cos(shooter.pitch), sp = Math.sin(shooter.pitch);
  const dir = { x: -Math.sin(shooter.yaw) * cp, y: sp, z: -Math.cos(shooter.yaw) * cp };
  const origin = { x: shooter.x, y: 1.55, z: shooter.z };
  const candidates = [1.22, 1.74]; // torso and helmet centers
  let best = null;
  for (let i = 0; i < candidates.length; i++) {
    const point = { x: target.x, y: candidates[i], z: target.z };
    const vx = point.x - origin.x, vy = point.y - origin.y, vz = point.z - origin.z;
    const t = vx * dir.x + vy * dir.y + vz * dir.z;
    if (t <= 0 || t > range) continue;
    const dx = vx - dir.x * t, dy = vy - dir.y * t, dz = vz - dir.z * t;
    const miss = Math.hypot(dx, dy, dz);
    const radius = i === 1 ? .34 : .66;
    const rayY = origin.y + dir.y * t;
    if (miss <= radius && !segmentBlocked(room, origin, dir, t, rayY) && (!best || t < best.distance)) best = { distance: t, headshot: i === 1 };
  }
  return best;
}
function handleMessage(peer, payload) {
  let msg;
  try { msg = JSON.parse(payload.toString('utf8')); } catch { return; }
  const room = rooms.get(peer.roomCode);
  if (!room || !msg || typeof msg.type !== 'string') return;
  const now = Date.now();

  if (msg.type === 'ready') {
    peer.ready = true;
    if (room.status === 'playing') send(peer, { type: 'spawn', ...publicPlayer(peer) });
    broadcast(room, { type: 'player-ready', id: peer.id, ready: true }, peer);
  } else if (msg.type === 'state') {
    const dt = Math.max(.03, Math.min(.25, (now - peer.lastMoveAt) / 1000));
    const nx = safeNumber(msg.x, peer.x), nz = safeNumber(msg.z, peer.z);
    const dx = nx - peer.x, dz = nz - peer.z, dist = Math.hypot(dx, dz);
    const maxTravel = 9.5 * dt + .4;
    let targetX, targetZ;
    if (dist > maxTravel) { const scale = maxTravel / dist; targetX = peer.x + dx * scale; targetZ = peer.z + dz * scale; }
    else { targetX = nx; targetZ = nz; }
    targetX = Math.max(-27.5, Math.min(27.5, targetX)); targetZ = Math.max(-27.5, Math.min(27.5, targetZ));
    // Authoritative axis-separated collision keeps operators from walking through arena cover.
    if (!movementBlocked(room, targetX, peer.z)) peer.x = targetX;
    if (!movementBlocked(room, peer.x, targetZ)) peer.z = targetZ;
    peer.yaw = safeNumber(msg.yaw, peer.yaw, -Math.PI * 4, Math.PI * 4);
    peer.pitch = safeNumber(msg.pitch, peer.pitch, -1.3, 1.3);
    peer.lastMoveAt = now;
    broadcast(room, { type: 'player-state', player: publicPlayer(peer) }, peer);
  } else if (msg.type === 'loadout') {
    if (WEAPONS[msg.weapon] && (room.status !== 'playing' || !peer.ready || !peer.alive)) {
      peer.weapon = msg.weapon; peer.ammo = WEAPONS[peer.weapon].mag; peer.reserve = WEAPONS[peer.weapon].mag * 4;
      send(peer, { type: 'ammo-state', ammo: peer.ammo, reserve: peer.reserve });
      broadcast(room, { type: 'player-loadout', id: peer.id, weapon: peer.weapon }, peer);
    }
  } else if (msg.type === 'reload') {
    const w = WEAPONS[peer.weapon];
    if (peer.alive && now >= peer.reloadingUntil && peer.ammo < w.mag && peer.reserve > 0) {
      peer.reloadingUntil = now + w.reload;
      send(peer, { type: 'reload-start', until: peer.reloadingUntil });
    }
  } else if (msg.type === 'shoot') {
    if (room.status !== 'playing' || !peer.ready || !peer.alive || now < peer.reloadingUntil) return;
    const w = WEAPONS[peer.weapon];
    if (now - peer.lastShotAt < w.rate || peer.ammo <= 0) return;
    peer.lastShotAt = now; peer.ammo--;
    send(peer, { type: 'ammo-state', ammo: peer.ammo, reserve: peer.reserve });
    broadcast(room, { type: 'player-shot', id: peer.id, x: peer.x, z: peer.z, yaw: peer.yaw, pitch: peer.pitch }, peer);
    let picked = null, pickedHit = null;
    for (const target of room.players.values()) {
      if (target === peer || target.team === peer.team || !target.alive || !target.ready) continue;
      const hit = lineHit(room, peer, target, w.range);
      if (hit && (!pickedHit || hit.distance < pickedHit.distance)) { picked = target; pickedHit = hit; }
    }
    if (picked) {
      const damage = Math.round(w.damage * (pickedHit.headshot ? 1.65 : 1));
      picked.health = Math.max(0, picked.health - damage);
      send(peer, { type: 'hit-confirm', targetId: picked.id, damage, headshot: pickedHit.headshot });
      send(picked, { type: 'player-damaged', health: picked.health, damage, from: peer.id });
      broadcast(room, { type: 'player-health', id: picked.id, health: picked.health }, peer);
      if (picked.health <= 0) {
        picked.alive = false; picked.deaths++; picked.respawnAt = now + 3500; peer.kills++;
        room.scores[peer.team]++;
        broadcast(room, { type: 'elimination', killerId: peer.id, victimId: picked.id, killerName: peer.name, victimName: picked.name, team: peer.team, scores: room.scores });
        if (room.mode === 'tdm' && room.scores[peer.team] >= SCORE_LIMIT) endMatch(room, 'score-limit');
      }
    }
  } else if (msg.type === 'grenade') {
    if (room.status !== 'playing' || !peer.ready || !peer.alive || now - peer.lastGrenadeAt < 2200) return;
    peer.lastGrenadeAt = now;
    const dir = { x: -Math.sin(peer.yaw), z: -Math.cos(peer.yaw) };
    const ex = peer.x + dir.x * 7.5, ez = peer.z + dir.z * 7.5;
    broadcast(room, { type: 'grenade-event', id: peer.id, x: ex, z: ez });
    for (const target of room.players.values()) {
      if (target === peer || target.team === peer.team || !target.alive || !target.ready) continue;
      const d = Math.hypot(target.x - ex, target.z - ez);
      if (d <= 5.5) {
        target.health = Math.max(0, target.health - Math.round(100 * (1 - d / 6)));
        send(target, { type: 'player-damaged', health: target.health, damage: Math.round(100 * (1 - d / 6)), from: peer.id });
        if (target.health <= 0) {
          target.alive = false; target.deaths++; target.respawnAt = now + 3500; peer.kills++; room.scores[peer.team]++;
          broadcast(room, { type: 'elimination', killerId: peer.id, victimId: target.id, killerName: peer.name, victimName: target.name, team: peer.team, scores: room.scores, grenade: true });
        }
      }
    }
  }
}
function removePeer(peer) {
  if (!peer || peer.closed) return;
  peer.closed = true;
  const room = rooms.get(peer.roomCode);
  if (!room) return;
  room.players.delete(peer.id);
  broadcast(room, { type: 'player-left', id: peer.id, name: peer.name });
  if (room.players.size === 0) rooms.delete(room.code);
  else {
    if (room.status === 'waiting' && room.players.size < 2) room.status = 'waiting';
    announceMatch(room);
  }
}
function parseFrames(peer, chunk) {
  peer.buffer = Buffer.concat([peer.buffer, chunk]);
  while (peer.buffer.length >= 2) {
    const b0 = peer.buffer[0], b1 = peer.buffer[1], opcode = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
    let length = b1 & 0x7f, offset = 2;
    if (length === 126) { if (peer.buffer.length < 4) return; length = peer.buffer.readUInt16BE(2); offset = 4; }
    else if (length === 127) { if (peer.buffer.length < 10) return; const n = peer.buffer.readBigUInt64BE(2); if (n > 4096n) { peer.socket.destroy(); return; } length = Number(n); offset = 10; }
    const maskBytes = masked ? 4 : 0;
    if (length > 4096) { peer.socket.destroy(); return; }
    if (peer.buffer.length < offset + maskBytes + length) return;
    const mask = masked ? peer.buffer.subarray(offset, offset + 4) : null;
    const start = offset + maskBytes;
    const body = Buffer.from(peer.buffer.subarray(start, start + length));
    peer.buffer = peer.buffer.subarray(start + length);
    if (masked && mask) for (let i = 0; i < body.length; i++) body[i] ^= mask[i & 3];
    if (opcode === 8) { peer.socket.end(wsFrame(8)); removePeer(peer); return; }
    if (opcode === 9) { peer.socket.write(wsFrame(10, body)); continue; }
    if (opcode === 1) handleMessage(peer, body);
  }
}

function pickQuickRoom(map, mode, ranked = false, rating = 0) {
  for (const room of rooms.values()) {
    const stillFilling = room.status === 'waiting' || (room.status === 'countdown' && room.countdownAt > Date.now() + 900);
    if (room.quick && stillFilling && room.players.size > 0 && room.players.size < MAX_PLAYERS && room.mode === mode && room.map === map && room.ranked === !!ranked && (!ranked || Math.abs((Number(rating)||0) - room.ratingCenter) <= (Date.now()-room.createdAt > 18000 ? 600 : 350))) return room;
  }
  let code;
  do { code = 'IV' + crypto.randomBytes(2).toString('hex').toUpperCase(); } while (rooms.has(code));
  const room = makeRoom(code, map, mode, ranked, true, rating); rooms.set(code, room); return room;
}

server.on('upgrade', (req, socket) => {
  let url;
  try { url = new URL(req.url, `http://${req.headers.host || 'localhost'}`); } catch { socket.destroy(); return; }
  if (url.pathname !== '/squad') { socket.destroy(); return; }
  const account = resolveToken(url.searchParams.get('token'));
  if (!account) { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${accept}`, '\r\n'].join('\r\n'));
  socket.setNoDelay(true);

  const map = MAPS.has(url.searchParams.get('map')) ? url.searchParams.get('map') : 'dust';
  const mode = MODES.has(url.searchParams.get('mode')) ? url.searchParams.get('mode') : 'tdm';
  const ranked = url.searchParams.get('ranked') === '1' && url.searchParams.get('queue') === '1';
  let room;
  if (url.searchParams.get('queue') === '1') room = pickQuickRoom(map, mode, ranked, account.rankPoints);
  else {
    const roomCode = (url.searchParams.get('room') || 'VEIL24').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'VEIL24';
    room = rooms.get(roomCode);
    if (!room) { room = makeRoom(roomCode, map, mode); rooms.set(roomCode, room); }
  }
  if (room.players.size >= MAX_PLAYERS || room.status === 'ended') { socket.write(wsFrame(1, JSON.stringify({ type: 'full' }))); socket.end(wsFrame(8)); return; }

  const id = crypto.randomBytes(4).toString('hex');
  const team = assignTeam(room);
  const index = countTeam(room, team);
  const spawn = spawnFor(team, index);
  const peer = {
    id, userId:account.id, name: safeText(account.callsign || account.username, 'OPERATOR', 16), team, roomCode: room.code, socket,
    buffer: Buffer.alloc(0), closed: false, ...spawn, pitch: 0, health: 100, alive: true,
    weapon: 'assault', ammo: WEAPONS.assault.mag, reserve: WEAPONS.assault.mag * 4, ready: false,
    kills: 0, deaths: 0, lastMoveAt: Date.now(), lastShotAt: 0, lastGrenadeAt: 0, reloadingUntil: 0
  };
  room.players.set(id, peer);
  send(peer, { type: 'welcome', id, room: room.code, team, account:publicAccount(account), self: publicPlayer(peer), players: [...room.players.values()].filter(p => p.id !== id).map(publicPlayer), match: matchSnapshot(room) });
  broadcast(room, { type: 'player-joined', player: publicPlayer(peer) }, peer);
  if (room.status === 'waiting') startCountdown(room);

  socket.on('data', data => parseFrames(peer, data));
  socket.on('close', () => removePeer(peer));
  socket.on('end', () => removePeer(peer));
  socket.on('error', () => removePeer(peer));
});

setInterval(() => {
  const now = Date.now();
  let sessionsChanged = false; for (const [key, value] of Object.entries(db.sessions)) if (value.expiresAt <= now) { delete db.sessions[key]; sessionsChanged = true; } if (sessionsChanged) persistStore();
  for (const room of rooms.values()) {
    if (room.status === 'waiting' && room.quick && room.players.size >= 2 && (room.players.size >= MAX_PLAYERS || now - room.createdAt >= QUEUE_FILL_MS)) startCountdown(room);
    if (room.status === 'countdown' && now >= room.countdownAt) startMatch(room);
    if (room.status !== 'playing') continue;
    for (const p of room.players.values()) {
      if (!p.alive && p.respawnAt && now >= p.respawnAt) {
        const s = spawnFor(p.team, countTeam(room, p.team));
        Object.assign(p, s, { health: 100, alive: true, ammo: WEAPONS[p.weapon].mag, reserve: Math.max(p.reserve, WEAPONS[p.weapon].mag * 2), reloadingUntil: 0 });
        send(p, { type: 'spawn', ...publicPlayer(p) });
        broadcast(room, { type: 'player-respawned', player: publicPlayer(p) }, p);
      }
      if (p.reloadingUntil && now >= p.reloadingUntil) {
        const w = WEAPONS[p.weapon];
        const take = Math.min(w.mag - p.ammo, p.reserve);
        p.ammo += take; p.reserve -= take; p.reloadingUntil = 0;
        send(p, { type: 'ammo-state', ammo: p.ammo, reserve: p.reserve });
      }
    }
    if (room.mode === 'domination') {
      for (const objective of room.objectives) {
        const nearby = { BLUE: 0, RED: 0 };
        for (const p of room.players.values()) if (p.alive && Math.hypot(p.x - objective.x, p.z - objective.z) <= 5) nearby[p.team]++;
        const controller = nearby.BLUE && !nearby.RED ? 'BLUE' : nearby.RED && !nearby.BLUE ? 'RED' : null;
        if (controller && objective.team !== controller) objective.team = controller;
        if (objective.team && now >= objective.scoreAt && controller === objective.team) {
          room.scores[objective.team]++; objective.scoreAt = now + 1500;
        }
      }
      if (room.scores.BLUE >= SCORE_LIMIT || room.scores.RED >= SCORE_LIMIT) endMatch(room, 'score-limit');
    }
    if (now >= room.endsAt) endMatch(room, 'time-limit');
    if (now - room.lastStateAt >= 500 && room.status === 'playing') { room.lastStateAt = now; announceMatch(room); }
  }
}, 100);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`IRON VEIL 8.1.5 server listening on http://0.0.0.0:${PORT}`);
  console.log(`Authenticated accounts: ${Object.keys(db.accounts).length}; authoritative 5v5 casual + ranked queues enabled.`);
});
