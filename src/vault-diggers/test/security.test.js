// Regression tests for the security audit findings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocket } from 'ws';
import { validateMessage, LIMITS } from '../public/validate.js';
import { makeLimiter } from '../public/ratelimit.js';
import { Room, livesFor } from '../game/room.js';
import { createServer } from '../server/server.js';

const XSS = '"><img src=x onerror=alert(1)>';

// ---- Finding 1 & 5: hostile host -> guest ------------------------------------------
test('validator neutralises markup and wrong types in host state', () => {
  const s = validateMessage({
    type: 'state', status: 'playing', lives: '5<b>', gold: [[1, 2]], holes: [], players: [
      { id: 1, name: { toString: () => XSS }, color: XSS, score: XSS, gold: '<i>', deaths: null, x: 'NaN', y: 1e99, anim: XSS },
    ], guards: [{ id: 0, type: XSS }], ev: [{ e: 'complete', id: 1, time: XSS }, { e: XSS }],
  });
  const p = s.players[0];
  assert.equal(p.color, '#cccccc');
  assert.equal(typeof p.name, 'string');
  assert.ok(p.name.length <= LIMITS.nameLen);
  for (const k of ['score', 'gold', 'deaths', 'x', 'y']) assert.equal(typeof p[k], 'number', k);
  assert.ok(Number.isFinite(p.y) && p.y <= LIMITS.maxH + 2);
  assert.equal(p.anim, 'idle');
  assert.equal(s.lives, 0);
  assert.equal(s.guards[0].type, 'G');
  assert.equal(s.ev.length, 1, 'unknown events dropped');
  assert.equal(typeof s.ev[0].time, 'number');
  assert.ok(!JSON.stringify(s).includes('<img'), 'no markup survives');
});

test('validator rejects oversized or malformed levels and caps lists', () => {
  const row = (w, c = ' ') => c.repeat(w);
  const ok = { type: 'level', w: 10, h: 5, tiles: Array(5).fill(row(10)), name: 'x', tip: XSS, pads: [[1, 1, '1'], [2, 2, XSS]] };
  const v = validateMessage(ok);
  assert.ok(v);
  assert.equal(v.pads.length, 1);
  assert.equal(validateMessage({ ...ok, w: 1e9, tiles: Array(5).fill(row(10)) }), null, 'huge width');
  assert.equal(validateMessage({ ...ok, h: 5000 }), null, 'huge height');
  assert.equal(validateMessage({ ...ok, tiles: Array(5).fill('<script>!!') }), null, 'bad tile characters');
  assert.equal(validateMessage({ ...ok, tiles: Array(4).fill(row(10)) }), null, 'row count mismatch');
  const flood = validateMessage({ type: 'state', players: Array(50).fill({ id: 1 }), guards: Array(500).fill({}), ev: Array(5000).fill({ e: 'gold' }) });
  assert.equal(flood.players.length, LIMITS.maxPlayers);
  assert.equal(flood.guards.length, LIMITS.maxGuards);
  assert.equal(flood.ev.length, LIMITS.maxEvents);
  assert.equal(validateMessage(null), null);
  assert.equal(validateMessage([]), null);
  assert.equal(validateMessage({ type: 'eval' }), null);
});

test('every message the real server sends passes the validator unchanged in meaning', () => {
  const room = new Room('v', { waitForStart: false, startLevel: 9 });
  const got = [];
  room.addPlayer('Ann', (m, raw) => got.push(raw ? JSON.parse(m) : m));
  room.tick(1 / 30);
  for (const m of got) assert.ok(validateMessage(m), m.type);
  const lvl = validateMessage(got.find((m) => m.type === 'level'));
  assert.equal(lvl.tiles.length, lvl.h);
  const st = validateMessage(got.find((m) => m.type === 'state'));
  assert.equal(st.players[0].name, 'Ann');
  assert.equal(st.guards.length, room.guards.length);
  assert.equal(st.gold.length, room.world.gold.size);
});

// ---- Finding 2: one runner per peer-to-peer connection ------------------------------
test('sim worker ignores repeated joins from the same connection', async () => {
  const out = [];
  // Recreate the served layout (sim-worker.js next to game/) in a temp dir.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vd-'));
  fs.copyFileSync(new URL('../public/sim-worker.js', import.meta.url), path.join(dir, 'sim-worker.js'));
  fs.symlinkSync(fileURLToPath(new URL('../game', import.meta.url)), path.join(dir, 'game'));
  globalThis.self = { postMessage: (m) => out.push(m) };
  await import(pathToFileURL(path.join(dir, 'sim-worker.js')).href);
  const send = (m) => globalThis.self.onmessage({ data: m });
  const realInterval = globalThis.setInterval;
  globalThis.setInterval = () => 0; // do not start the 30 Hz loop in the test process
  send({ op: 'init', code: 'w' });
  globalThis.setInterval = realInterval;
  for (let i = 0; i < 6; i++) send({ op: 'join', cid: 'g1', name: XSS });
  const welcomes = out.filter((m) => JSON.parse(m.data).type === 'welcome');
  assert.equal(welcomes.length, 1, 'only one runner created');
  assert.ok(!JSON.parse(welcomes[0].data).name.includes('<'), 'name sanitised in the worker');
  delete globalThis.self;
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---- Finding 4: no life farming by leaving and rejoining ----------------------------
test('leaving and rejoining does not add lives; new teammates still do', () => {
  const room = new Room('lives', { waitForStart: false });
  room.addPlayer('a', () => {});
  const b = room.addPlayer('b', () => {});
  assert.equal(room.lives, livesFor(2));
  for (let i = 0; i < 5; i++) {
    room.removePlayer(room.players.size === 2 ? b.id : -1);
    room.removePlayer([...room.players.values()].find((p) => p.name === 'b')?.id);
    room.addPlayer('b', () => {});
  }
  assert.equal(room.lives, livesFor(2), 'rejoining is free of bonus lives');
  room.addPlayer('c', () => {});
  assert.equal(room.lives, livesFor(3), 'a genuinely new teammate adds lives');
});

// ---- Finding 7: rate limiting --------------------------------------------------------
test('token bucket allows bursts then throttles', () => {
  let t = 0;
  const lim = makeLimiter(10, 20, () => t);
  let ok = 0;
  for (let i = 0; i < 100; i++) if (lim.take()) ok++;
  assert.equal(ok, 20);
  t += 1000;
  ok = 0;
  for (let i = 0; i < 100; i++) if (lim.take()) ok++;
  assert.equal(ok, 10);
});

// ---- Findings 3 & 7: server limits ---------------------------------------------------
async function withServer(opts, fn) {
  const { server } = createServer({ heartbeatMs: 60000, ...opts });
  await new Promise((r) => server.listen(0, r));
  const url = `ws://localhost:${server.address().port}/ws`;
  try { await fn(url, server.address().port); } finally { server.close(); server.closeAllConnections(); }
}
const connect = (url, headers = {}) => new Promise((resolve) => {
  const ws = new WebSocket(url, { headers });
  ws.on('open', () => resolve({ ws, ok: true }));
  ws.on('unexpected-response', (_req, res) => resolve({ ws, ok: false, status: res.statusCode }));
  ws.on('error', () => resolve({ ws, ok: false }));
});
const closed = (ws) => new Promise((r) => (ws.readyState === 3 ? r() : ws.on('close', (code) => r(code))));

test('server caps connections per IP and rejects foreign origins', async () => {
  await withServer({ maxPerIp: 2 }, async (url, port) => {
    const a = await connect(url), b = await connect(url), c = await connect(url);
    assert.ok(a.ok && b.ok);
    assert.equal(c.ok, false);
    assert.equal(c.status, 429);
    a.ws.close(); await closed(a.ws);
    await new Promise((r) => setTimeout(r, 50));
    const d = await connect(url);
    assert.ok(d.ok, 'slot freed after close');
    b.ws.close(); d.ws.close();
  });
  await withServer({}, async (url, port) => {
    const evil = await connect(url, { Origin: 'https://evil.example' });
    assert.equal(evil.status, 403);
    const same = await connect(url, { Origin: `http://localhost:${port}` });
    assert.ok(same.ok);
    same.ws.close();
  });
  await withServer({ allowedOrigins: ['https://therealryanbonham.github.io'] }, async (url) => {
    const pages = await connect(url, { Origin: 'https://therealryanbonham.github.io' });
    assert.ok(pages.ok, 'allow-listed origin');
    pages.ws.close();
  });
});

test('server closes floods, idle sockets and enforces the room cap', async () => {
  await withServer({ msgRate: 10, msgBurst: 10, maxDrops: 50, joinTimeoutMs: 300, maxRooms: 1 }, async (url) => {
    const idle = await connect(url);
    assert.equal(await closed(idle.ws), 1008, 'idle socket closed after join timeout');

    const flood = await connect(url);
    flood.ws.send(JSON.stringify({ type: 'join', room: 'r1', name: 'f' }));
    for (let i = 0; i < 500; i++) flood.ws.send(JSON.stringify({ type: 'input', dx: 1, dy: 0 }));
    assert.equal(await closed(flood.ws), 1008, 'flooding socket closed');

    const a = await connect(url);
    a.ws.send(JSON.stringify({ type: 'join', room: 'r1', name: 'a' }));
    await new Promise((r) => setTimeout(r, 100));
    const b = await connect(url);
    const msgs = [];
    b.ws.on('message', (d) => msgs.push(JSON.parse(d)));
    b.ws.send(JSON.stringify({ type: 'join', room: 'r2', name: 'b' }));
    await closed(b.ws);
    assert.ok(msgs.some((m) => m.type === 'error'), 'second room refused when at the cap');
    a.ws.close();
  });
});

test('server sends hardening headers on static files', async () => {
  await withServer({}, async (_url, port) => {
    const res = await fetch(`http://localhost:${port}/`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal((await fetch(`http://localhost:${port}/vendor/peerjs/peerjs.min.js`)).status, 200);
    assert.equal((await fetch(`http://localhost:${port}/vendor/peerjs/LICENSE`)).status, 404);
  });
});

// ---- Finding 8: CSP stays in sync with the inline import map --------------------------
test('CSP hash matches the inline import map', () => {
  const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
  const hash = crypto.createHash('sha256').update(map).digest('base64');
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(csp.includes(`'sha256-${hash}'`), 'update the CSP hash after editing the import map');
  assert.ok(!/script-src[^;]*'unsafe-inline'/.test(csp));
  assert.equal((html.match(/<script(?![^>]*\bsrc=)(?![^>]*importmap)[^>]*>/g) || []).length, 0, 'no other inline scripts');
});
