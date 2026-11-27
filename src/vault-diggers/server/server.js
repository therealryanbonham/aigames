import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room, TICK_HZ } from '../game/room.js';
import { makeLimiter } from '../public/ratelimit.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const GAME = path.join(ROOT, 'game');
const THREE = path.join(ROOT, 'node_modules', 'three');
const PEERJS = path.join(ROOT, 'node_modules', 'peerjs', 'dist');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
};

function resolveStatic(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  if (p === '/') p = '/index.html';
  let base = PUBLIC, rel = p;
  if (p.startsWith('/vendor/three/')) {
    rel = p.slice('/vendor/three/'.length);
    if (!/^(build|examples\/jsm)\//.test(rel)) return null;
    base = THREE;
  } else if (p.startsWith('/vendor/peerjs/')) {
    rel = p.slice('/vendor/peerjs/'.length);
    if (rel !== 'peerjs.min.js') return null;
    base = PEERJS;
  } else if (p.startsWith('/game/')) {
    rel = p.slice('/game/'.length);
    base = GAME;
  }
  const full = path.normalize(path.join(base, rel));
  return full.startsWith(base + path.sep) ? full : null;
}

// Abuse limits (override with environment variables).
const DEFAULTS = {
  maxRooms: 200,          // MAX_ROOMS
  maxConnections: 800,    // MAX_CONNECTIONS
  maxPerIp: 8,            // MAX_CONN_PER_IP
  joinTimeoutMs: 10000,   // a socket must join a room within this time
  heartbeatMs: 30000,     // ping interval; sockets that miss a pong are dropped
  msgRate: 60, msgBurst: 120, maxDrops: 600, // per-socket message budget
  trustProxy: false,      // TRUST_PROXY=1: take the client IP from X-Forwarded-For
  allowedOrigins: [],     // ALLOWED_ORIGINS=https://a.example,https://b.example (same-host is always allowed)
};
const fromEnv = () => ({
  ...DEFAULTS,
  ...(process.env.MAX_ROOMS && { maxRooms: Number(process.env.MAX_ROOMS) }),
  ...(process.env.MAX_CONNECTIONS && { maxConnections: Number(process.env.MAX_CONNECTIONS) }),
  ...(process.env.MAX_CONN_PER_IP && { maxPerIp: Number(process.env.MAX_CONN_PER_IP) }),
  trustProxy: process.env.TRUST_PROXY === '1',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean),
});

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const cleanName = (s) => String(s ?? '').replace(/[^\w \-.]/g, '').trim().slice(0, 12) || 'Digger';
const ROOM_RE = /^[A-Za-z0-9_-]{1,16}$/;

export function createServer(options = {}) {
  const opt = { ...fromEnv(), ...options };
  const rooms = new Map();
  const perIp = new Map();

  const server = http.createServer((req, res) => {
    if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain', ...securityHeaders }); return res.end('vault-diggers'); }
    const file = resolveStatic(req.url || '/');
    if (!file) { res.writeHead(404, securityHeaders); return res.end('Not found'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, securityHeaders); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...securityHeaders });
      res.end(data);
    });
  });

  const clientIp = (req) => {
    if (opt.trustProxy) {
      const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      if (xf) return xf;
    }
    return req.socket.remoteAddress || 'unknown';
  };
  const originOk = (req) => {
    const origin = req.headers.origin;
    if (!origin) return true; // non-browser clients send no Origin; they get the same limits
    try {
      if (new URL(origin).host === req.headers.host) return true;
    } catch { return false; }
    return opt.allowedOrigins.includes(origin);
  };

  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 2048,
    verifyClient: ({ req }, done) => {
      if (!originOk(req)) return done(false, 403, 'Origin not allowed');
      if (wss.clients.size >= opt.maxConnections) return done(false, 503, 'Server full');
      if ((perIp.get(clientIp(req)) || 0) >= opt.maxPerIp) return done(false, 429, 'Too many connections');
      done(true);
    },
  });

  wss.on('connection', (ws, req) => {
    const ip = clientIp(req);
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    let room = null, player = null, drops = 0;
    const limiter = makeLimiter(opt.msgRate, opt.msgBurst);
    const send = (msg, raw) => { if (ws.readyState === 1) ws.send(raw ? msg : JSON.stringify(msg)); };
    const joinTimer = setTimeout(() => { if (!player) ws.close(1008, 'join timeout'); }, opt.joinTimeoutMs);
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (data) => {
      if (!limiter.take()) {
        if (++drops > opt.maxDrops) ws.close(1008, 'rate limit');
        return;
      }
      let m;
      try { m = JSON.parse(data.toString()); } catch { return; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return;

      if (m.type === 'join' && !player) {
        const code = ROOM_RE.test(m.room) ? m.room : 'public';
        let r = rooms.get(code);
        if (!r) {
          if (rooms.size >= opt.maxRooms) { send({ type: 'error', message: 'The server is busy. Try again later.' }); ws.close(1013, 'busy'); return; }
          r = new Room(code); rooms.set(code, r);
        }
        const p = r.addPlayer(cleanName(m.name), send);
        if (!p) { send({ type: 'error', message: `Room "${code}" is full (4 players max).` }); return; }
        room = r; player = p;
        clearTimeout(joinTimer);
      } else if (player && m.type === 'input') {
        room.setInput(player, m.dx, m.dy);
      } else if (player && m.type === 'dig') {
        room.digRequest(player, m.dir);
      } else if (player && m.type === 'pause') {
        room.togglePause(player);
      }
    });

    ws.on('close', () => {
      clearTimeout(joinTimer);
      const left = (perIp.get(ip) || 1) - 1;
      if (left > 0) perIp.set(ip, left); else perIp.delete(ip);
      if (room && player) room.removePlayer(player.id);
    });
    ws.on('error', () => ws.terminate());
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, opt.heartbeatMs);

  const timer = setInterval(() => {
    for (const [code, r] of rooms) {
      if (r.size === 0) { rooms.delete(code); continue; }
      r.tick(1 / TICK_HZ);
    }
  }, 1000 / TICK_HZ);

  server.on('close', () => { clearInterval(timer); clearInterval(heartbeat); });
  return { server, rooms };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createServer().server.listen(port, () => console.log(`Vault Diggers on http://localhost:${port}`));
}
