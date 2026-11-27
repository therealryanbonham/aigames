// Level checks shared by the test suite and scripts/find-seeds.mjs.
import { World } from '../game/world.js';
import { Room } from '../game/room.js';
import { reach, makeBot } from './helpers.js';
import { staticMetrics, clearRate, parTime } from './balance.js';

const doorCells = (w) => { const d = []; w.base.forEach((r, y) => r.forEach((c, x) => { if (c === 'D') d.push(w.key(x, y)); })); return d; };

/** Structural and winnability problems (empty list = fine). */
export function structuralProblems(def) {
  const out = [];
  if (def.tiles.length !== def.h || def.tiles.some((r) => r.length !== def.w)) return ['bad shape'];
  if (def.w > 64 || def.h > 40) out.push('larger than the 64x40 client limit');
  const w = new World(def);
  if (w.spawns.length < 4) out.push('needs 4 player spawns');
  if (!def.tiles[0].includes('S')) out.push('exit ladder must reach row 0');
  for (const pad of w.pads) if (!w.padPartner(pad)) out.push(`pad ${pad.id} has no twin`);
  w.exitOn = true;
  const doors = doorCells(w);
  const spawns = w.spawns.map((s) => [s.x, s.y]);
  const exit = w.base[0].indexOf('S');
  const goals = [...w.gold.values()].map((g) => w.key(g.x, g.y)).concat(w.key(exit, 0));
  const closed = reach(w, spawns);
  for (const k of w.keys.values()) if (!closed.has(w.key(k.x, k.y))) out.push(`key ${k.x},${k.y} unreachable with doors shut`);
  if (w.keys.size < doors.length) out.push('not enough keys for the doors');
  if (def.requires?.key && !goals.some((t) => !closed.has(t))) out.push('nothing is locked behind a door');
  doors.forEach((d) => w.doorsOpen.add(d));
  const all = reach(w, spawns);
  for (const t of goals) if (!all.has(t)) out.push(`target ${t % w.w},${(t / w.w) | 0} unreachable`);
  if (out.length) return out;
  for (const k of all) {
    const from = reach(w, [[k % w.w, (k / w.w) | 0]]);
    for (const t of goals) if (!from.has(t)) { out.push(`soft-lock: from ${k % w.w},${(k / w.w) | 0} cannot reach ${t % w.w},${(t / w.w) | 0}`); return out; }
  }
  for (const g of w.guardSpawns) if (!all.has(w.key(g.x, g.y))) out.push(`guard ${g.x},${g.y} stranded`);
  const noDig = reach(w, spawns, { dig: false });
  const missing = [...w.gold.values()].filter((g) => !noDig.has(w.key(g.x, g.y)));
  if (def.requires?.dig && !missing.length) out.push('should require digging');
  if (!def.requires?.dig && missing.length) out.push(`should not require digging (${missing.map((g) => `${g.x},${g.y}`).join(' ')})`);
  return out;
}

/** Par time limit grows with map size. */
export const parLimit = (def) => Math.max(90, Math.round((def.w * def.h) / 14));

/** Bot with no guards clears the level (real rules). Returns seconds or null. */
export function botClearTime(def, limit = 600) {
  const room = new Room('bot', { levels: [def], waitForStart: false });
  const p = room.addPlayer('Bot', () => {});
  room.guards = []; room.syncGuardCount = () => {}; p.inv = 1e9;
  const bot = makeBot(room, p);
  let t = 0;
  while (room.status === 'playing' && t < limit) { bot(); room.tick(1 / 30); t += 1 / 30; }
  return room.status === 'complete' ? Math.round(t) : null;
}

/** Balance problems (empty list = fine). Slow: plays the level with bots. */
export function balanceProblems(def, { soloRuns = 3, quadRuns = 2 } = {}) {
  const out = [];
  const m = staticMetrics(def);
  if (m.area / m.guards4 < 120) out.push(`crowded: ${Math.round(m.area / m.guards4)} cells per guard`);
  if (m.minGuardDist < 12) out.push(`guard starts ${m.minGuardDist} tiles from a spawn`);
  if (m.guards1 > 7) out.push('more than 7 guards solo');
  const par = parTime(0, [def]);
  if (par > parLimit(def)) out.push(`par ${par}s over ${parLimit(def)}s`);
  if (out.length) return out;
  const solo = clearRate(0, 1, soloRuns, [def]);
  if (solo.rate < 2 / 3) out.push(`solo bot cleared ${Math.round(solo.rate * 100)}%`);
  const quad = clearRate(0, 4, quadRuns, [def]);
  if (quad.rate < 1 / 2) out.push(`4-player bots cleared ${Math.round(quad.rate * 100)}%`);
  return out;
}
