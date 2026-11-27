import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../game/levels.js';
import { World } from '../game/world.js';
import { Room, livesFor, activeGuardCount } from '../game/room.js';
import { createServer } from '../server/server.js';
import { WebSocket } from 'ws';

const SPD = { h: 5, v: 4 };
const run = (w, e, input, secs, spd = SPD) => { for (let t = 0; t < secs * 60; t++) w.step(e, input, 1 / 60, spd); };
const mk = (rows) => new World({ w: rows[0].length, h: rows.length, tiles: rows });

test('entity falls, lands on brick and walks', () => {
  const w = mk(['     ', '     ', '     ', '#####']);
  const e = { x: 2, y: 0, dir: 1, fall: false };
  run(w, e, { dx: 0, dy: 0 }, 1);
  assert.equal(e.y, 2);
  run(w, e, { dx: 1, dy: 0 }, 0.2);
  assert.ok(e.x > 2.5);
  run(w, e, { dx: 1, dy: 0 }, 2);
  assert.ok(e.x <= 4.5 && e.y === 2);
});

test('ladders climb up and stop at the top', () => {
  const w = mk(['     ', '  H  ', '  H  ', '  H  ', '#####']);
  const e = { x: 2, y: 3, dir: 1, fall: false };
  run(w, e, { dx: 0, dy: -1 }, 2);
  assert.equal(e.y, 1);
  run(w, e, { dx: 0, dy: 1 }, 2);
  assert.equal(e.y, 3);
});

test('rope holds, down drops', () => {
  const w = mk(['     ', ' --- ', '     ', '     ', '#####']);
  const e = { x: 1, y: 1, dir: 1, fall: false };
  run(w, e, { dx: 1, dy: 0 }, 0.3);
  assert.equal(e.y, 1);
  assert.ok(e.x > 1);
  run(w, e, { dx: 0, dy: 1 }, 1);
  assert.equal(e.y, 3);
});

test('digging opens a hole that refills and crushes occupants', () => {
  const w = mk(['     ', '     ', '#####']);
  const e = { x: 1, y: 1, dir: 1, fall: false };
  assert.ok(w.dig(e, 1));
  assert.equal(w.tile(2, 2), ' ');
  assert.equal(w.dig(e, 1), false, 'already dug');
  assert.equal(w.dig(e, -1) && w.tile(0, 2), ' ');
  assert.equal(w.updateHoles(1).length, 0);
  assert.equal(w.updateHoles(10).length, 2);
  assert.equal(w.tile(2, 2), '#');
});

test('guard pathfinding climbs ladders toward the target', () => {
  const w = mk(['     ', '   H ', '   H ', '#####']);
  const step = w.nextStep(0, 2, 3, 0);
  assert.deepEqual(step, { x: 1, y: 2 });
  assert.deepEqual(w.nextStep(3, 2, 3, 0), { x: 3, y: 1 });
});

// Small hand-made test maps (rows top to bottom). 'P' player, 'G' guard, 'E' extra guard.
const lvl = (rows, extra = {}) => ({ name: 't', tip: 't', w: rows[0].length, h: rows.length, tiles: rows, ...extra });
const ticks = (room, secs) => { for (let i = 0; i < secs * 30; i++) room.tick(1 / 30); };

const FLAT = lvl([
  '          S         ',
  '          S         ',
  '####################',
  '                    ',
  'PPPP   $       E  G ',
  '====================',
]);

test('room: collecting all gold reveals exit; reaching top completes the level', () => {
  const room = new Room('t', { waitForStart: false, levels: [FLAT, FLAT] });
  const msgs = [];
  const p = room.addPlayer('Ann', (m, raw) => msgs.push(raw ? JSON.parse(m) : m));
  assert.equal(msgs[0].type, 'welcome');
  assert.equal(msgs[1].type, 'level');
  room.guards = [];
  p.x = 7; p.y = 4;
  room.tick(1 / 30);
  assert.equal(room.world.exitOn, true);
  p.x = 10; p.y = 0;
  room.tick(1 / 30);
  assert.equal(room.status, 'complete');
  assert.ok(p.score >= 600);
  ticks(room, 6);
  assert.equal(room.levelIndex, 1);
});

test('room: guard contact kills; game over retries the same level with fresh lives', () => {
  const room = new Room('t2', { waitForStart: false, levels: [FLAT, FLAT], startLevel: 1 });
  const p = room.addPlayer('Bob', () => {});
  p.inv = 0;
  room.lives = 0;
  room.guards[0].x = p.x; room.guards[0].y = p.y;
  room.tick(1 / 30);
  assert.equal(p.alive, false);
  assert.equal(room.status, 'gameover');
  ticks(room, 7);
  assert.equal(room.status, 'playing');
  assert.equal(room.levelIndex, 1, 'retry same level');
  assert.equal(room.lives, livesFor(1));
  assert.equal(p.alive, true);
});

test('room caps at 4 players; extra guards and lives scale with runners', () => {
  const room = new Room('t3', { waitForStart: false, levels: [FLAT] });
  room.addPlayer('p0', () => {});
  assert.equal(room.guards.length, 1, 'solo: base guard only');
  assert.equal(room.lives, livesFor(1));
  room.addPlayer('p1', () => {});
  assert.equal(room.guards.length, 1, 'duo: no extra guard yet');
  assert.equal(room.lives, livesFor(2));
  room.addPlayer('p2', () => {});
  assert.equal(room.guards.length, 2, 'trio: extra guard joins');
  room.addPlayer('p3', () => {});
  assert.equal(room.guards.length, 2, 'only as many extras as the map defines');
  assert.equal(room.addPlayer('x', () => {}), null);
  for (const def of LEVELS) {
    const w = new World(def);
    assert.ok(activeGuardCount(w, 4) >= activeGuardCount(w, 1));
  }
});

test('guards do not merge into one another while chasing', () => {
  const map = lvl([
    '                              ',
    'P  G G G                     P',
    '==============================',
  ]);
  const room = new Room('stack', { waitForStart: false, levels: [map] });
  const p = room.addPlayer('A', () => {});
  p.inv = 1e9;
  Object.assign(p, { x: 29, y: 1 });
  let minGap = 99;
  for (let i = 0; i < 30 * 8; i++) {
    room.setInput(p, 0, 0);
    room.tick(1 / 30);
    const xs = room.guards.map((g) => g.x).sort((a, b) => a - b);
    for (let j = 1; j < xs.length; j++) minGap = Math.min(minGap, xs[j] - xs[j - 1]);
  }
  assert.ok(minGap > 0.5, `guards overlapped (gap ${minGap.toFixed(2)})`);
  assert.ok(room.guards.every((g) => g.x > 20), 'guards still reached the runner');
});

test('guards chase through teleporters; pads recharge after use', () => {
  const map = lvl([
    '         =         ',
    'P      1 = 1     P ',
    '===================',
  ]);
  const room = new Room('tp', { waitForStart: false, levels: [map] });
  const p = room.addPlayer('A', () => {});
  room.guards = [{ id: 0, x: 2, y: 1, home: { x: 2, y: 1 }, dir: 1, anim: 'idle', fall: false, trapped: false,
    trapT: 0, thinkT: 0, next: null, type: 'G', padLock: false, spawnT: 0, speed: 3 }];
  room.syncGuardCount = () => {};
  Object.assign(p, { x: 17, y: 1, inv: 1e9 });
  const tp = [];
  for (let i = 0; i < 30 * 6; i++) { room.tick(1 / 30); tp.push(...room.events.filter((e) => e.e === 'tp')); }
  assert.ok(tp.some((e) => e.kind === 'g'), 'guard used the pad');
  assert.ok(room.guards[0].x > 10, 'guard crossed the wall');
  // a runner stepping on right after cannot bounce back: pair is recharging
  Object.assign(p, { x: 11, y: 1, padLock: false });
  room.world.usePad(room.world.pads[0]);
  room.tick(1 / 30);
  assert.ok(p.x > 10, 'pad offline while recharging');
});

test('respawning guards go to distinct free spawn points and fade in', () => {
  const map = lvl([
    '                              ',
    'P   G  G  G               P   ',
    '==============================',
  ]);
  const room = new Room('rg', { waitForStart: false, levels: [map] });
  room.addPlayer('A', () => {});
  for (const g of room.guards) room.respawnGuard(g);
  const spots = new Set(room.guards.map((g) => `${g.x},${g.y}`));
  assert.equal(spots.size, room.guards.length, 'no two guards share a spawn');
  assert.ok(room.guards.every((g) => g.spawnT > 0), 'guards fade in harmlessly');
});

test('respawn: dead player returns after the delay, away from guards, and survives', () => {
  for (let lvlIdx = 0; lvlIdx < LEVELS.length; lvlIdx++) {
    const room = new Room('rs' + lvlIdx, { waitForStart: false, startLevel: lvlIdx });
    const p = room.addPlayer('R', () => {});
    p.inv = 0;
    for (const s of room.world.spawns) {
      room.guards[0].x = s.x; room.guards[0].y = s.y;
      room.killPlayer(p);
      ticks(room, 3);
      assert.equal(p.alive, true, 'respawned');
      assert.ok(room.guards.every((g) => g.spawnT > 0 || Math.hypot(g.x - p.x, g.y - p.y) >= 3), 'no active guard next to respawn');
      ticks(room, 2);
      assert.equal(p.alive, true, 'survived the invulnerability window');
      room.lives = 6;
    }
  }
});

test('new joiners get a longer grace period', () => {
  const room = new Room('grace', { waitForStart: false });
  const p = room.addPlayer('J', () => {});
  assert.ok(p.inv >= 5);
});

test('gold on a rope can be grabbed by running underneath it', () => {
  const map = lvl([
    '      S     ',
    '  ------    ',
    'P   $  $   P',
    '============',
  ].map((r, i) => (i === 1 ? '  --%---    ' : i === 2 ? 'P       $  P' : r)));
  const room = new Room('under', { waitForStart: false, levels: [map] });
  const p = room.addPlayer('U', () => {});
  room.guards = [];
  Object.assign(p, { x: 0, y: 2, inv: 99 });
  room.setInput(p, 1, 0);
  ticks(room, 1.2);
  assert.equal(room.world.gold.has(room.world.key(4, 1)), false, 'rope gold grabbed from below');
  assert.equal(room.world.gold.has(room.world.key(8, 2)), true);
});

test('two websocket clients share a room', async () => {
  const { server } = createServer();
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const open = (name) => new Promise((resolve) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const st = { ws, last: null, welcome: null };
    ws.on('message', (d) => {
      const m = JSON.parse(d);
      if (m.type === 'welcome') st.welcome = m;
      if (m.type === 'state') st.last = m;
    });
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'join', room: 'abc', name })); resolve(st); });
  });
  const a = await open('A'), b = await open('B');
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(a.last.players.length, 2);
  assert.notEqual(a.welcome.id, b.welcome.id);
  const before = a.last.players.find((p) => p.id === a.welcome.id).x;
  assert.equal(a.last.hold, 'ready', 'level waits for a key');
  a.ws.send(JSON.stringify({ type: 'input', dx: 1, dy: 0 }));
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(b.last.hold, 'countdown', 'both players see the countdown');
  b.ws.send(JSON.stringify({ type: 'pause' }));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(a.last.hold, 'paused', 'B paused for everyone');
  assert.equal(a.last.holdBy, 'B');
  a.ws.send(JSON.stringify({ type: 'pause' }));
  await new Promise((r) => setTimeout(r, 3400));
  assert.equal(b.last.hold, null);
  assert.ok(b.last.players.find((p) => p.id === a.welcome.id).x > before);

  const res = await fetch(`http://localhost:${port}/vendor/three/build/three.module.js`);
  assert.equal(res.status, 200);
  assert.equal((await fetch(`http://localhost:${port}/vendor/three/package.json`)).status, 404);
  assert.equal((await fetch(`http://localhost:${port}/..%2fpackage.json`)).status, 404);
  a.ws.close(); b.ws.close();
  server.close(); server.closeAllConnections();
});


test('levels start held until a runner presses a key, then count down', () => {
  const room = new Room('ready', { levels: [FLAT] });
  const p = room.addPlayer('A', () => {});
  const g = room.guards[0], gx = g.x;
  assert.equal(room.hold, 'ready');
  ticks(room, 3);
  assert.equal(room.levelTime, 0, 'world frozen while waiting');
  assert.equal(g.x, gx);
  room.setInput(p, 1, 0);
  assert.equal(room.hold, 'countdown');
  ticks(room, 1);
  assert.equal(room.hold, 'countdown', 'still counting down');
  assert.equal(p.x, 0, 'no movement during the countdown');
  ticks(room, 2.2);
  assert.equal(room.hold, null);
  assert.ok(p.x > 0, 'held key applies once play starts');
  const snap = room.snapshot();
  assert.equal(snap.hold, null);
});

test('pause is shared: any runner pauses or resumes for everyone', () => {
  const room = new Room('pause', { levels: [FLAT], waitForStart: false });
  const a = room.addPlayer('Ann', () => {});
  const b = room.addPlayer('Bob', () => {});
  room.setInput(a, 1, 0);
  ticks(room, 0.5);
  const ax = a.x;
  room.togglePause(b);
  assert.equal(room.hold, 'paused');
  assert.equal(room.snapshot().holdBy, 'Bob');
  room.togglePause(b); // too soon: ignored (anti-spam cooldown)
  assert.equal(room.hold, 'paused');
  ticks(room, 2);
  assert.equal(a.x, ax, 'everyone frozen');
  room.togglePause(a); // a different runner may resume immediately
  assert.equal(room.hold, 'countdown');
  ticks(room, 3.2);
  assert.equal(room.hold, null);
  assert.ok(a.x > ax, 'play resumed');
});

test('pause freezes hole timers, respawns and invulnerability', () => {
  const room = new Room('freeze', { levels: [FLAT], waitForStart: false });
  const p = room.addPlayer('A', () => {});
  room.guards = [];
  Object.assign(p, { x: 6, y: 4 });
  room.world.holes.set(room.world.key(8, 5), { x: 8, y: 5, age: 0 });
  room.killPlayer(p);
  room.togglePause(p);
  const inv = p.inv;
  ticks(room, 10);
  assert.ok(room.world.holes.size === 1 && room.world.holes.values().next().value.age === 0, 'hole timer frozen');
  assert.equal(p.alive, false, 'respawn timer frozen');
  assert.equal(p.inv, inv);
});

test('dig or pause messages also start a waiting level', () => {
  const room = new Room('ready2', { levels: [FLAT] });
  const p = room.addPlayer('A', () => {});
  room.digRequest(p, 1);
  assert.equal(room.hold, 'countdown');
  const r2 = new Room('ready3', { levels: [FLAT] });
  const q = r2.addPlayer('B', () => {});
  r2.togglePause(q);
  assert.equal(r2.hold, 'countdown');
});

test('a new level after clearing one waits for a key again', () => {
  const room = new Room('next', { levels: [FLAT, FLAT] });
  const p = room.addPlayer('A', () => {});
  room.setInput(p, 1, 0); ticks(room, 3.2);
  assert.equal(room.hold, null);
  room.guards = [];
  room.world.gold.clear(); room.world.exitOn = true;
  Object.assign(p, { x: 10, y: 0 });
  ticks(room, 6);
  assert.equal(room.levelIndex, 1);
  assert.equal(room.hold, 'ready');
});

test('multiplayer: each runner may start 3 pauses per level; solo is unlimited', () => {
  const room = new Room('mp', { levels: [FLAT, FLAT], waitForStart: false });
  const a = room.addPlayer('A', () => {});
  room.addPlayer('B', () => {});
  for (let i = 0; i < 3; i++) {
    room.togglePause(a); assert.equal(room.hold, 'paused', `pause ${i + 1}`);
    ticks(room, 1.1); room.togglePause(a); ticks(room, 3.2); assert.equal(room.hold, null);
    ticks(room, 1.1);
  }
  room.togglePause(a);
  assert.equal(room.hold, null, '4th pause refused');
  assert.ok(room.events.some((e) => e.e === 'nopause' && e.id === a.id));
  const solo = new Room('solo', { levels: [FLAT], waitForStart: false });
  const s = solo.addPlayer('S', () => {});
  for (let i = 0; i < 6; i++) { solo.togglePause(s); ticks(solo, 1.1); solo.togglePause(s); ticks(solo, 3.2); ticks(solo, 1.1); }
  solo.togglePause(s);
  assert.equal(solo.hold, 'paused', 'solo pauses are unlimited');
});

test('a ladder that ends under a rope can be climbed onto the rope and off to the side', () => {
  // ladder in column 2 rises from the ground to a rope at row 1; floor at row 2 has a gap to the right
  const w = mk([
    '      ',
    '##----',
    '##H   ',
    '  H   ',
    '======',
  ]);
  const e = { x: 2, y: 3, dir: 1, fall: false };
  run(w, e, { dx: 0, dy: -1 }, 1.5);
  assert.equal(e.y, 1, 'reached the rope');
  run(w, e, { dx: 1, dy: 0 }, 0.4);
  assert.ok(e.x > 3 && e.y === 1 && !e.fall, 'hand-over-hand along the rope');
  assert.ok(w.moves(2, 2).some(([x, y]) => x === 2 && y === 1), 'pathfinding knows the move too');
});

test('no level has a rope or gap drawn over a ladder', () => {
  for (const def of LEVELS) {
    for (let y = 1; y < def.h; y++) for (let x = 0; x < def.w; x++) {
      const c = def.tiles[y][x], above = def.tiles[y - 1][x];
      // a ladder top directly under a rope cell is fine only if it is still a ladder below the rope
      if ('-%'.includes(above) && 'H&'.includes(c)) assert.fail(`${def.name}: rope over ladder top at ${x},${y - 1}`);
    }
  }
});

test('every ladder top lets you get off the ladder', () => {
  for (const def of LEVELS) {
    const w = new World(def);
    w.exitOn = true;
    for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) {
      if (w.tile(x, y) !== 'H' || w.tile(x, y - 1) === 'H') continue; // only the top rung of each ladder
      const out = w.moves(x, y).filter(([nx, ny]) => !(nx === x && ny === y + 1));
      assert.ok(out.length > 0, `${def.name}: ladder top at ${x},${y} is a dead end`);
    }
  }
});
