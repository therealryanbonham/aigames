// Balance metrics shared by test/balance.test.js and `npm run balance`.
import { LEVELS } from '../game/levels.js';
import { World } from '../game/world.js';
import { Room, activeGuardCount, livesFor } from '../game/room.js';
import { reach, makeBot } from './helpers.js';

export function staticMetrics(def) {
  const w = new World(def);
  w.exitOn = true;
  w.base.forEach((r, y) => r.forEach((c, x) => { if (c === 'D') w.doorsOpen.add(w.key(x, y)); }));
  const area = reach(w, w.spawns.map((s) => [s.x, s.y])).size;
  const minGuardDist = Math.min(...w.guardSpawns.flatMap((g) => w.spawns.map((s) => Math.abs(g.x - s.x) + Math.abs(g.y - s.y))));
  return { area, gold: w.gold.size, guards1: activeGuardCount(w, 1), guards4: activeGuardCount(w, 4), minGuardDist };
}

/** Play a level with `players` dodge-bots against live guards. */
export function playthrough(idx, players = 1, limit = 600, seed = 0, levels = LEVELS) {
  const room = new Room('bal', { waitForStart: false, startLevel: idx, levels });
  const ps = [];
  for (let i = 0; i < players; i++) ps.push(room.addPlayer('Bot' + i, () => {}));
  const bots = ps.map((p, i) => makeBot(room, p, { dodge: true, seed: seed ? seed * 7 + i : 0 }));
  let t = 0;
  const startLives = room.lives;
  let gameOver = false;
  const causes = {};
  while (t < limit) {
    bots.forEach((b) => b());
    room.tick(1 / 30);
    for (const e of room.events) if (e.e === 'die') causes[e.cause] = (causes[e.cause] || 0) + 1;
    t += 1 / 30;
    if (room.status === 'gameover') { gameOver = true; break; }
    if (room.status === 'complete') break;
  }
  const deaths = ps.reduce((n, p) => n + p.deaths, 0);
  return { causes, cleared: room.status === 'complete', time: Math.round(t), deaths, startLives, gameOver, goldLeft: room.world.gold.size };
}

export function parTime(idx, levels = LEVELS) {
  const room = new Room('par', { waitForStart: false, startLevel: idx, levels });
  const p = room.addPlayer('Bot', () => {});
  room.guards = []; room.syncGuardCount = () => {}; p.inv = 1e9;
  const bot = makeBot(room, p);
  let t = 0;
  while (room.status === 'playing' && t < 900) { bot(); room.tick(1 / 30); t += 1 / 30; }
  return Math.round(t);
}

export function clearRate(idx, players, runs = 6, levels = LEVELS) {
  let ok = 0, deaths = 0, time = 0;
  for (let r = 1; r <= runs; r++) {
    const res = playthrough(idx, players, 900, r, levels);
    if (res.cleared) { ok++; time += res.time; }
    deaths += res.deaths;
  }
  return { rate: ok / runs, deaths: deaths / runs, time: ok ? Math.round(time / ok) : null };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const runs = Number(process.env.RUNS) || 6;
  const rows = LEVELS.map((def, i) => {
    const m = staticMetrics(def);
    const fmt = (c) => `${Math.round(c.rate * 100)}% ${c.time ?? '-'}s ${c.deaths.toFixed(1)}d`;
    return {
      level: `${i + 1} ${def.name}`, size: `${def.w}x${def.h}`, gold: m.gold, guards: `${m.guards1}-${m.guards4}`,
      cellsPerGuard: Math.round(m.area / m.guards4), guardDist: m.minGuardDist, par: parTime(i) + 's',
      solo: fmt(clearRate(i, 1, runs)), duo: fmt(clearRate(i, 2, runs)), quad: fmt(clearRate(i, 4, runs)),
    };
  });
  console.table(rows);
  void livesFor;
}
