// Seeded level generator for the larger campaign levels. The same seed always produces the same map.
// Seeds are chosen by scripts/find-seeds.mjs so every level passes the winnability and balance tests.
//
// Structure follows the hand-made levels: brick floors every 3 rows, ladders between floors,
// gaps (some bridged by ropes), sealed vaults (dig in through the roof, out through the floor),
// strongrooms (steel box with a door; the team needs a key), teleporter pads, and an optional
// steel wall splitting the map in two halves joined only by pads.

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * opts: { name, tip, w, h, seed, guards, fast, extras, vaults, rooms, pads, split, gaps, ropes, gold, ladders }
 * Returns a level def or null if the seed cannot place everything (the seed finder skips those).
 */
export function generate(opts) {
  const {
    name, tip, w, h, seed, guards = 3, fast = 0, extras = 2, vaults = 0, rooms = 0, pads = 0,
    split = false, gaps = 6, ropes = 0.6, gold = 24, ladders = 1,
  } = opts;
  const rnd = mulberry32(seed);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const g = Array.from({ length: h }, () => Array(w).fill(' '));
  const floors = [];
  for (let y = h - 1; y >= 2; y -= 3) floors.push(y);
  const top = floors[floors.length - 1];
  const bands = floors.slice(0, -1); // a band = lower floor f, ladders reach the floor above (f - 3)

  g[h - 1].fill('=');
  floors.slice(1).forEach((y) => g[y].fill('#'));

  // ---- halves
  const wallX = Math.floor(w / 2) - 1;
  const segments = split ? [[0, wallX - 1], [wallX + 2, w - 1]] : [[0, w - 1]];
  if (split) for (let y = 0; y < h; y++) { g[y][wallX] = '='; g[y][wallX + 1] = '='; }
  const segOf = (x) => segments.findIndex(([a, b]) => x >= a && x <= b);

  // reserved[f] = set of columns where no ladder of band f may stand and floor f may not be gapped
  const noLadder = new Map(), noGap = new Map();
  const reserve = (map, f, a, b) => { if (!map.has(f)) map.set(f, new Set()); for (let x = a; x <= b; x++) map.get(f).add(x); };
  const free = (map, f, x) => !(map.get(f)?.has(x));

  // player spawn columns on the ground floor stay clear of ladders
  const spawnXs = [1, 2, w - 3, w - 2];
  reserve(noLadder, h - 1, 0, 3); reserve(noLadder, h - 1, w - 4, w - 1);

  // ---- vaults and strongrooms (boxes under floor f, interior rows f+1..f+2, floor f+3 below)
  const boxes = [];
  const boxFloors = floors.filter((f) => f >= top && f + 3 <= h - 4);
  const placeBox = (kind) => {
    for (let tries = 0; tries < 60; tries++) {
      const f = boxFloors[ri(0, boxFloors.length - 1)];
      const seg = segments[ri(0, segments.length - 1)];
      const width = ri(5, 7); // walls included
      const a = ri(seg[0] + 3, seg[1] - width - 2);
      const b = a + width - 1;
      if (a < seg[0] + 2 || b > seg[1] - 2) continue;
      if (boxes.some((o) => Math.abs(o.f - f) < 6 && a <= o.b + 3 && b >= o.a - 3)) continue;
      boxes.push({ kind, f, a, b });
      // no ladders through the roof, interior or floor; no gaps in roof or floor
      reserve(noLadder, f + 3, a - 1, b + 1); reserve(noLadder, f + 6, a - 1, b + 1);
      reserve(noGap, f, a - 1, b + 1); reserve(noGap, f + 3, a - 1, b + 1);
      if (kind === 'room') reserve(noLadder, f + 3, a - 2, a - 1); // keep the door approach clear
      return true;
    }
    return false;
  };
  for (let i = 0; i < vaults; i++) if (!placeBox('vault')) return null;
  for (let i = 0; i < rooms; i++) if (!placeBox('room')) return null;

  // ---- ladders: every band gets at least two per segment, spaced apart
  for (const f of bands) {
    for (const [a, b] of segments) {
      const want = Math.max(2, Math.round(((b - a + 1) / 11) * ladders));
      const xs = [];
      for (let tries = 0; xs.length < want && tries < 400; tries++) {
        const x = ri(a, b);
        if (!free(noLadder, f, x) || xs.some((o) => Math.abs(o - x) < 4)) continue;
        xs.push(x);
      }
      if (xs.length < 2) return null;
      for (const x of xs) for (let y = f - 4; y <= f - 1; y++) if (g[y][x] !== '=') g[y][x] = 'H';
      for (const x of xs) reserve(noGap, f, x - 1, x + 1); // keep footing at the bottom of each ladder
    }
  }

  // ---- build boxes (after ladders so walls win)
  for (const bx of boxes) {
    const { f, a, b } = bx;
    for (let y = f + 1; y <= f + 2; y++) for (let x = a; x <= b; x++) g[y][x] = ' ';
    if (bx.kind === 'vault') {
      for (let y = f + 1; y <= f + 2; y++) { g[y][a] = '#'; g[y][b] = '#'; }
    } else {
      for (let x = a; x <= b; x++) g[f][x] = '=';
      g[f + 1][a] = '='; g[f + 2][a] = 'D';
      for (let y = f + 1; y <= f + 2; y++) g[y][b] = '=';
    }
  }

  // ---- gaps in brick floors, some bridged by ropes
  const gapFloors = floors.slice(1, -1);
  for (let i = 0, tries = 0; i < gaps && tries < 400; tries++) {
    const f = gapFloors[ri(0, gapFloors.length - 1)];
    const len = ri(1, 3);
    const x0 = ri(1, w - len - 2);
    let ok = true;
    for (let x = x0 - 1; x <= x0 + len; x++) if (g[f][x] !== '#' || !free(noGap, f, x) || g[f - 1][x] !== ' ') ok = false;
    if (!ok) continue;
    for (let x = x0; x < x0 + len; x++) g[f][x] = ' ';
    if (rnd() < ropes) for (let x = x0 - 1; x <= x0 + len; x++) if (g[f - 1][x] === ' ') g[f - 1][x] = '-';
    reserve(noGap, f, x0 - 2, x0 + len + 1);
    i++;
  }

  // ---- standing cells: row above a floor, empty, with solid footing
  const solidAt = (x, y) => y >= h || g[y][x] === '#' || g[y][x] === '=';
  const standing = [];
  for (const f of floors) {
    const y = f - 1;
    for (let x = 0; x < w; x++) if (g[y][x] === ' ' && solidAt(x, y + 1)) standing.push([x, y]);
  }
  const inBox = (x, y) => boxes.find((bx) => x > bx.a && x < bx.b && (y === bx.f + 1 || y === bx.f + 2));
  const taken = new Set();
  const take = (x, y, c) => { g[y][x] = c; taken.add(y * w + x); };
  const isFree = (x, y) => g[y][x] === ' ' && !taken.has(y * w + x);

  // ---- exit: hidden ladder above the top floor, not on a ladder column
  const exitCands = [];
  for (let x = 2; x < w - 2; x++) if (g[top - 1][x] === ' ' && g[top][x] === '#' && (!split || x !== wallX && x !== wallX + 1)) exitCands.push(x);
  if (!exitCands.length) return null;
  const exitX = exitCands[ri(0, exitCands.length - 1)];
  for (let y = 0; y < top; y++) g[y][exitX] = 'S';

  // ---- spawns
  for (const x of spawnXs) { if (g[h - 2][x] !== ' ') return null; take(x, h - 2, 'P'); }

  // ---- teleporter pads
  let padId = 1;
  const padPairs = split ? Math.max(2, pads) : pads;
  for (let i = 0; i < padPairs && padId <= 4; i++) {
    let placed = false;
    for (let tries = 0; tries < 300 && !placed; tries++) {
      const [x1, y1] = standing[ri(0, standing.length - 1)];
      const [x2, y2] = standing[ri(0, standing.length - 1)];
      if (!isFree(x1, y1) || !isFree(x2, y2) || inBox(x1, y1) || inBox(x2, y2)) continue;
      if (Math.abs(x1 - x2) + Math.abs(y1 - y2) < w / 2) continue;
      if (split && segOf(x1) === segOf(x2)) continue;
      if (spawnXs.includes(x1) && y1 === h - 2) continue;
      take(x1, y1, String(padId)); take(x2, y2, String(padId));
      padId++; placed = true;
    }
    if (!placed) return null;
  }

  // ---- gold inside boxes (leave one interior cell free so you can dig out)
  for (const bx of boxes) {
    const xs = [];
    for (let x = bx.a + 1; x < bx.b; x++) xs.push(x);
    const n = Math.min(3, xs.length - 1); // the last interior cell stays empty: you dig out from next to it
    for (let i = 0; i < n; i++) take(xs[i], bx.f + 2, '$');
  }
  // keys: one per strongroom, outside any box
  const keyCount = boxes.filter((b) => b.kind === 'room').length;
  for (let i = 0, tries = 0; i < keyCount && tries < 500; tries++) {
    const [x, y] = standing[ri(0, standing.length - 1)];
    if (!isFree(x, y) || inBox(x, y) || y === h - 2) continue;
    take(x, y, 'k'); i++;
  }

  // ---- gold spread across floors
  const outside = standing.filter(([x, y]) => !inBox(x, y));
  const bandsN = floors.length;
  const perBand = Math.ceil(gold / bandsN);
  let placedGold = 0;
  for (const f of floors) {
    const cells = outside.filter(([, y]) => y === f - 1);
    for (let i = 0, tries = 0; i < perBand && placedGold < gold && tries < 200; tries++) {
      const [x, y] = cells[ri(0, cells.length - 1)] || [];
      if (x === undefined || !isFree(x, y) || g[y][x - 1] === '$' || g[y][x + 1] === '$') continue;
      take(x, y, '$'); i++; placedGold++;
    }
  }
  // a few nuggets on ropes and ladders
  for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] === '-' && rnd() < 0.08) g[y][x] = '%';
  }

  // ---- guards: far from spawns and from each other
  const roster = [...Array(guards).fill('G'), ...Array(fast).fill('F'), ...Array(extras).fill('E')];
  const placedG = [];
  for (const c of roster) {
    let ok = false;
    for (let tries = 0; tries < 600 && !ok; tries++) {
      const [x, y] = outside[ri(0, outside.length - 1)];
      if (!isFree(x, y)) continue;
      if (spawnXs.some((sx) => Math.abs(sx - x) + Math.abs(h - 2 - y) < 14)) continue;
      if (placedG.some(([gx, gy]) => Math.abs(gx - x) + Math.abs(gy - y) < 8)) continue;
      take(x, y, c); placedG.push([x, y]); ok = true;
    }
    if (!ok) return null;
  }

  return {
    name, tip, w, h, tiles: g.map((r) => r.join('')),
    requires: { dig: vaults > 0, key: rooms > 0 }, seed,
  };
}
