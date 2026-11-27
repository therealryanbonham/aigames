// Level definitions. Legend:
//  '#' diggable brick   '=' solid block   'H' ladder   '-' rope
//  'S' hidden ladder (appears once all gold is taken)
//  '$' gold   '%' gold on a rope   '&' gold on a ladder   'P' player spawn
//  'G' guard   'F' fast guard   'E' extra guard (one activates per player beyond the first)
//  'k' key   'D' locked door (a key opens it; keys are shared by the team)
//  '1'-'4' teleporter pad (two pads with the same digit are linked)
//
// Floors sit every 3 rows: ground is row h-1, then h-4, h-7, ... Runners stand on the row above a floor.
// Design rules are enforced by test/levels.test.js and test/balance.test.js.
import { generate } from './levelgen.js';

function build(name, w, h, tip, fn) {
  const g = Array.from({ length: h }, () => Array(w).fill(' '));
  const floors = [];
  for (let y = h - 1; y >= 2; y -= 3) floors.push(y);
  const top = floors[floors.length - 1];
  const api = {
    w, h, floors, top,
    set: (x, y, c) => { g[y][x] = c; },
    // ropes and gaps never overwrite a ladder (a ladder top under a rope must stay climbable)
    row: (y, x0, x1, c) => { for (let x = x0; x <= x1; x++) if (!((c === '-' || c === ' ') && g[y][x] === 'H')) g[y][x] = c; },
    col: (x, y0, y1, c) => { for (let y = y0; y <= y1; y++) g[y][x] = c; },
    many: (c, pts) => pts.forEach(([x, y]) => {
      if (/[PGFEk1-4]/.test(c) && g[y][x] !== ' ') throw new Error(`${name}: '${c}' at ${x},${y} overlaps '${g[y][x]}'`);
      g[y][x] = c;
    }),
    /** Player spawns: two at each end of the ground floor so a respawn can dodge a camping guard. */
    spawns: () => { const y = h - 2; [[1, y], [2, y], [w - 3, y], [w - 2, y]].forEach(([x, yy]) => api.many('P', [[x, yy]])); },
    gold: (pts) => pts.forEach(([x, y]) => { g[y][x] = g[y][x] === '-' ? '%' : g[y][x] === 'H' ? '&' : '$'; }),
    /** Brick floors on every level except the ground. */
    floorsAll: (c = '#') => { g[h - 1].fill('='); floors.slice(1).forEach((y) => g[y].fill(c)); },
    /** Ladder from standing on floor f up to standing on the floor above. */
    lad: (x, f) => { for (let y = f - 4; y <= f - 1; y++) g[y][x] = 'H'; },
    /** Hole in floor f from x0..x1, optionally bridged by a rope. */
    gap: (f, x0, x1, rope = false) => {
      for (let x = x0; x <= x1; x++) if (g[f][x] !== 'H') g[f][x] = ' ';
      if (rope) for (let x = x0 - 1; x <= x1 + 1; x++) if (g[f - 1][x] !== 'H') g[f - 1][x] = '-';
    },
    /** Sealed vault under floor f between wall columns a and b (dig in through the roof, out through the floor). */
    vault: (f, a, b) => { for (let y = f + 1; y <= f + 2; y++) { g[y][a] = '#'; g[y][b] = '#'; } },
    exit: (x) => { for (let y = 0; y < top; y++) g[y][x] = 'S'; },
  };
  fn(api);
  return { name, tip, w, h, tiles: g.map((r) => r.join('')), requires: api.requires || {} };
}

// Levels 11-25: larger generated maps. `seed` values were picked by scripts/find-seeds.mjs.
// Difficulty climbs through size, guard count, fast guards, vaults, strongrooms and split maps.
export const GENERATED = [
  { name: 'Long Haul', w: 52, h: 28, seed: 1, guards: 3, extras: 2, vaults: 1, gaps: 6, gold: 26,
    tip: 'Bigger vaults ahead. Use C to toggle the overview camera and plan a route.' },
  { name: 'Strongroom', w: 52, h: 28, seed: 2, guards: 3, extras: 2, rooms: 1, gaps: 6, gold: 26,
    tip: 'A steel strongroom: nobody can dig in. Find the key.' },
  { name: 'Crossing', w: 52, h: 30, seed: 1, guards: 3, extras: 2, split: true, pads: 2, gaps: 4, gold: 26,
    tip: 'Two halves joined only by teleporters. Guards follow you through when the pads recharge.' },
  { name: 'Twin Vaults', w: 56, h: 30, seed: 1, guards: 3, fast: 1, extras: 2, vaults: 2, gaps: 6, gold: 28,
    tip: 'Two sealed vaults. Trap the fast guard before you dig in.' },
  { name: 'Key Ring', w: 56, h: 30, seed: 1, guards: 3, fast: 1, extras: 2, rooms: 2, gaps: 8, gold: 28,
    tip: 'Two strongrooms, two keys. Split up and share the keys.' },
  { name: 'Rift', w: 56, h: 32, seed: 1, guards: 3, fast: 1, extras: 2, split: true, vaults: 1, pads: 2, gaps: 6, gold: 30,
    tip: 'A rift splits the mine, and one side hides a vault.' },
  { name: 'Hanging Gardens', w: 56, h: 32, seed: 2, guards: 3, fast: 1, extras: 2, gaps: 14, ropes: 0.85, gold: 30,
    tip: 'Ropes everywhere. Drop through gaps to shake off pursuers.' },
  { name: 'Deep Store', w: 60, h: 32, seed: 1, guards: 3, fast: 1, extras: 2, vaults: 2, rooms: 1, gaps: 8, gold: 30,
    tip: 'Vaults and a strongroom. Plan who digs and who fetches the key.' },
  { name: 'Labyrinth', w: 60, h: 34, seed: 3, guards: 3, fast: 1, extras: 2, ladders: 0.75, pads: 2, gaps: 8, gold: 32,
    tip: 'Fewer ladders mean longer routes. The pads are your shortcuts.' },
  { name: 'Fortress', w: 60, h: 34, seed: 2, guards: 3, fast: 1, extras: 2, vaults: 1, rooms: 2, gaps: 8, gold: 32,
    tip: 'Two strongrooms and a vault guard the gold.' },
  { name: 'Shattered', w: 60, h: 36, seed: 8, guards: 3, fast: 1, extras: 2, split: true, vaults: 2, pads: 3, gaps: 10, gold: 34,
    tip: 'A split map with vaults on both sides. Watch the pad lights.' },
  { name: 'The Pit', w: 64, h: 36, seed: 1, guards: 3, fast: 1, extras: 2, vaults: 3, gaps: 10, gold: 34,
    tip: 'Three vaults and two fast guards. Keep moving.' },
  { name: 'Clockwork', w: 64, h: 38, seed: 2, guards: 3, fast: 2, extras: 2, vaults: 2, rooms: 1, pads: 3, gaps: 10, gold: 36,
    tip: 'Pads, vaults and a strongroom. Time the pad recharges.' },
  { name: 'Gauntlet', w: 64, h: 40, seed: 2, guards: 4, fast: 1, extras: 2, vaults: 2, rooms: 2, gaps: 12, gold: 38,
    tip: 'The longest climb yet. Lives are precious.' },
  { name: 'Crown Jewels', w: 64, h: 40, seed: 15, guards: 4, fast: 1, extras: 2, split: true, vaults: 3, rooms: 1, pads: 3, gaps: 12, gold: 40,
    tip: 'The final heist. Every trick at once. Work as a team.' },
];

export const LEVELS = [
  // ---------------------------------------------------------------- 32 x 18
  build('Warm Up', 32, 18, 'Grab every gold nugget, then climb the escape ladder that appears.', (l) => {
    l.floorsAll();
    l.lad(4, 17); l.lad(27, 17);
    l.lad(10, 14); l.lad(22, 14);
    l.lad(3, 11); l.lad(17, 11); l.lad(28, 11);
    l.lad(8, 8); l.lad(25, 8);
    l.lad(14, 5); l.lad(4, 5);
    l.gap(8, 15, 16);
    l.exit(29);
    l.gold([[9, 16], [20, 16], [14, 13], [28, 13], [6, 10], [24, 10], [12, 7], [30, 7], [20, 4], [9, 1], [22, 1]]);
    l.many('G', [[21, 7], [11, 4]]);
    l.spawns();
  }),
  build('Rope Walk', 32, 18, 'Hang from ropes to cross gaps. Press down to let go.', (l) => {
    l.floorsAll();
    l.lad(3, 17); l.lad(26, 17);
    l.lad(8, 14); l.lad(21, 14);
    l.lad(2, 11); l.lad(14, 11); l.lad(29, 11);
    l.lad(9, 8); l.lad(24, 8);
    l.lad(5, 5); l.lad(18, 5);
    l.gap(14, 12, 16, true); l.gap(11, 22, 24, true); l.gap(8, 15, 18, true); l.gap(5, 9, 11, true);
    l.exit(12);
    l.gold([[10, 16], [20, 16], [14, 13], [5, 13], [27, 13], [23, 10], [8, 10], [17, 7], [29, 7],
      [10, 4], [24, 4], [3, 1], [26, 1]]);
    l.many('G', [[19, 10], [26, 4]]);
    l.spawns();
  }),
  build('Dig Site', 32, 18, 'Sealed gold! Dig (Z / X) through the vault roof, then dig through its floor to get out.', (l) => {
    l.requires = { dig: true };
    l.floorsAll();
    l.lad(4, 17); l.lad(26, 17);
    l.lad(10, 14); l.lad(23, 14);
    l.lad(3, 11); l.lad(28, 11);
    l.lad(7, 8); l.lad(20, 8);
    l.lad(13, 5); l.lad(27, 5);
    l.vault(8, 12, 17); // interior cols 13-16, rows 9-10
    l.gap(5, 22, 23);
    l.exit(5);
    l.gold([[13, 10], [14, 10], [15, 10], [8, 16], [18, 16], [15, 13], [29, 13], [7, 10], [24, 10],
      [10, 7], [26, 7], [20, 4], [9, 1], [24, 1]]);
    l.many('G', [[22, 10], [17, 4]]);
    l.spawns();
  }),
  // ---------------------------------------------------------------- 40 x 22
  build('Twin Towers', 40, 22, 'Bigger vault. Dig a hole in front of a guard to trap it for a few seconds.', (l) => {
    l.floorsAll();
    l.row(9, 15, 24, ' '); l.row(8, 14, 25, '-'); // central chasm with a long rope
    l.row(12, 15, 24, ' ');
    l.lad(4, 21); l.lad(20, 21); l.lad(35, 21);
    l.lad(9, 18); l.lad(30, 18);
    l.lad(3, 15); l.lad(13, 15); l.lad(26, 15); l.lad(37, 15);
    l.lad(7, 12); l.lad(32, 12);
    l.lad(11, 9); l.lad(28, 9);
    l.lad(5, 6); l.lad(19, 6); l.lad(34, 6);
    l.exit(20);
    l.gold([[12, 20], [27, 20], [32, 20], [4, 17], [19, 17], [34, 17], [8, 14], [20, 14], [31, 14],
      [3, 11], [20, 11], [36, 11], [8, 8], [19, 8], [32, 8], [14, 5], [26, 5], [8, 2], [31, 2]]);
    l.many('G', [[24, 14], [33, 8], [9, 5]]);
    l.many('E', [[30, 2]]);
    l.spawns();
  }),
  build('Locked Up', 40, 22, 'Keys open blue doors. Keys are shared by the whole team, so split up.', (l) => {
    l.requires = { key: true };
    l.floorsAll();
    l.lad(5, 21); l.lad(33, 21);
    l.lad(11, 18); l.lad(27, 18);
    l.lad(3, 15); l.lad(20, 15); l.lad(36, 15);
    l.lad(9, 12); l.lad(37, 12);
    l.lad(4, 9); l.lad(17, 9); l.lad(35, 9);
    l.lad(12, 6); l.lad(26, 6);
    // Strongroom on standing row 11: steel roof and walls, door on the west side.
    l.row(9, 25, 32, '='); l.col(24, 10, 10, '='); l.col(33, 10, 11, '='); l.set(24, 11, 'D');
    // The exit side of the top floor is behind a door.
    l.set(31, 2, 'D');
    l.many('k', [[30, 20], [2, 14]]);
    l.exit(36);
    l.gold([[14, 20], [24, 20], [8, 17], [22, 17], [36, 17], [11, 14], [28, 14], [26, 11], [29, 11], [32, 11],
      [14, 11], [8, 8], [28, 8], [5, 5], [20, 5], [33, 5], [6, 2], [16, 2], [34, 2]]);
    l.many('G', [[30, 14], [21, 2]]);
    l.many('E', [[36, 8], [14, 8]]);
    l.spawns();
  }),
  build('Portal Plaza', 40, 22, 'A wall splits the vault. Glowing pads link the halves. Guards use them too, and each pad needs a moment to recharge.', (l) => {
    l.floorsAll();
    l.col(19, 0, 21, '='); l.col(20, 0, 21, '=');
    l.lad(4, 21); l.lad(14, 21); l.lad(25, 21); l.lad(35, 21);
    l.lad(9, 18); l.lad(30, 18);
    l.lad(3, 15); l.lad(16, 15); l.lad(23, 15); l.lad(36, 15);
    l.lad(8, 12); l.lad(31, 12);
    l.lad(13, 9); l.lad(26, 9);
    l.lad(5, 6); l.lad(34, 6);
    l.gap(12, 11, 12); l.gap(12, 27, 28);
    l.many('1', [[18, 20], [21, 20]]);
    l.many('2', [[18, 11], [21, 11]]);
    l.many('3', [[2, 2], [37, 2]]);
    l.exit(24);
    l.gold([[9, 20], [30, 20], [2, 17], [14, 17], [25, 17], [37, 17], [8, 14], [32, 14], [4, 11], [14, 11],
      [26, 11], [35, 11], [10, 8], [29, 8], [16, 5], [23, 5], [9, 2], [30, 2]]);
    l.many('G', [[12, 8], [28, 14]]);
    l.many('E', [[7, 5], [33, 5]]);
    l.spawns();
  }),
  build('Deep Mine', 40, 22, 'Two vaults to crack. Orange guards are fast.', (l) => {
    l.requires = { dig: true };
    l.floorsAll();
    l.lad(3, 21); l.lad(22, 21); l.lad(36, 21);
    l.lad(14, 18); l.lad(31, 18);
    l.lad(4, 15); l.lad(18, 15); l.lad(35, 15);
    l.lad(11, 12); l.lad(31, 12);
    l.lad(2, 9); l.lad(20, 9); l.lad(37, 9);
    l.lad(8, 6); l.lad(30, 6);
    l.vault(15, 6, 12); // interior 7-11 rows 16-17
    l.vault(6, 23, 28); // interior 24-27 rows 7-8
    l.gold([[7, 17], [9, 17], [11, 17], [24, 8], [25, 8], [27, 8], [14, 20], [30, 20], [5, 17], [26, 17],
      [8, 14], [25, 14], [37, 14], [4, 11], [15, 11], [33, 11], [10, 5], [24, 5], [35, 5], [5, 2], [19, 2], [33, 2]]);
    l.exit(14);
    l.many('G', [[30, 11]]);
    l.many('F', [[27, 2]]);
    l.many('E', [[5, 8], [14, 5]]);
    l.spawns();
  }),
  // ---------------------------------------------------------------- 48 x 26
  build('Stairway', 48, 26, 'A big vault. Holes refill after 6 seconds, so keep moving.', (l) => {
    l.floorsAll();
    // staggered floors make a zig-zag climb
    l.row(22, 40, 47, ' '); l.row(19, 0, 7, ' '); l.row(16, 40, 47, ' '); l.row(13, 0, 7, ' ');
    l.row(10, 40, 47, ' '); l.row(7, 0, 7, ' ');
    l.lad(10, 25); l.lad(24, 25); l.lad(37, 25); l.lad(44, 25);
    l.lad(13, 22); l.lad(30, 22);
    l.lad(9, 19); l.lad(22, 19); l.lad(36, 19);
    l.lad(15, 16); l.lad(32, 16);
    l.lad(11, 13); l.lad(26, 13); l.lad(38, 13);
    l.lad(17, 10); l.lad(33, 10);
    l.lad(12, 7); l.lad(28, 7); l.lad(42, 7);
    l.row(15, 18, 24, '-'); l.row(9, 20, 27, '-');
    l.exit(45);
    l.gold([[6, 24], [18, 24], [31, 24], [42, 24], [8, 21], [22, 21], [36, 21], [16, 18], [29, 18], [38, 18],
      [12, 15], [21, 15], [35, 15], [10, 12], [20, 12], [31, 12], [44, 12], [14, 9], [24, 9], [37, 9],
      [16, 6], [33, 6], [45, 6], [9, 3], [22, 3], [37, 3]]);
    l.many('G', [[28, 18], [18, 12], [40, 6]]);
    l.many('E', [[30, 9], [26, 3], [8, 3]]);
    l.spawns();
  }),
  build('Grand Vault', 48, 26, 'When the exit opens the alarm sounds and every guard speeds up.', (l) => {
    l.requires = { dig: true };
    l.floorsAll();
    l.lad(4, 25); l.lad(19, 25); l.lad(33, 25); l.lad(44, 25);
    l.lad(10, 22); l.lad(24, 22); l.lad(39, 22);
    l.lad(3, 19); l.lad(16, 19); l.lad(35, 19); l.lad(45, 19);
    l.lad(9, 16); l.lad(23, 16); l.lad(38, 16);
    l.lad(2, 13); l.lad(15, 13); l.lad(32, 13); l.lad(44, 13);
    l.lad(8, 10); l.lad(25, 10); l.lad(40, 10);
    l.lad(4, 7); l.lad(18, 7); l.lad(35, 7);
    l.gap(19, 6, 7, true); l.gap(13, 20, 22, true); l.gap(10, 33, 35, true); l.gap(7, 11, 13, true);
    l.vault(16, 26, 33); // interior 27-32 rows 17-18
    l.many('1', [[14, 24], [46, 3]]);
    l.exit(27);
    l.gold([[27, 18], [29, 18], [31, 18], [12, 24], [26, 24], [40, 24], [5, 21], [20, 21], [34, 21], [46, 21],
      [10, 18], [21, 18], [40, 18], [6, 15], [19, 15], [36, 15], [46, 15], [11, 12], [28, 12], [41, 12],
      [3, 9], [17, 9], [31, 9], [44, 9], [10, 6], [27, 6], [42, 6], [8, 3], [22, 3], [38, 3]]);
    l.many('G', [[36, 18], [12, 12], [30, 9]]);
    l.many('F', [[42, 12]]);
    l.many('E', [[7, 9], [40, 3], [21, 3]]);
    l.spawns();
  }),
  build('Master Heist', 48, 26, 'Everything at once: vaults, doors, pads and fast guards. Work as a team.', (l) => {
    l.requires = { dig: true, key: true };
    l.floorsAll();
    l.col(23, 0, 25, '='); l.col(24, 0, 25, '=');
    // west half
    l.lad(4, 25); l.lad(15, 25);
    l.lad(9, 22); l.lad(19, 22);
    l.lad(3, 19); l.lad(16, 19);
    l.lad(8, 16); l.lad(20, 16);
    l.lad(2, 13); l.lad(14, 13);
    l.lad(7, 10); l.lad(19, 10);
    l.lad(4, 7); l.lad(15, 7);
    l.vault(13, 9, 14); // interior 10-13 rows 14-15, holds a key
    // east half
    l.lad(28, 25); l.lad(42, 25);
    l.lad(31, 22); l.lad(45, 22);
    l.lad(27, 19); l.lad(39, 19);
    l.lad(32, 16); l.lad(44, 16);
    l.lad(26, 13); l.lad(38, 13);
    l.lad(31, 10); l.lad(43, 10);
    l.lad(28, 7); l.lad(34, 7);
    l.vault(19, 33, 38); // interior 34-37 rows 20-21
    l.many('1', [[22, 24], [25, 24]]);
    l.many('2', [[22, 12], [25, 12]]);
    l.many('3', [[1, 3], [26, 3]]);
    l.set(36, 3, 'D'); // exit side of the top floor is locked
    l.many('k', [[11, 15]]);
    l.exit(44);
    l.gold([[10, 15], [12, 15], [34, 21], [36, 21], [8, 24], [18, 24], [31, 24], [38, 24], [5, 21], [16, 21],
      [29, 21], [42, 21], [10, 18], [20, 18], [30, 18], [41, 18], [5, 12], [17, 12], [29, 12], [41, 12],
      [11, 9], [21, 9], [34, 9], [46, 9], [8, 6], [18, 6], [32, 6], [44, 6], [10, 3], [30, 3]]);
    l.many('G', [[18, 18], [40, 15]]);
    l.many('F', [[35, 12]]);
    l.many('E', [[20, 3], [11, 6], [33, 3]]);
    l.spawns();
  }),
  ...GENERATED.map((spec) => {
    const def = generate(spec);
    if (!def) throw new Error(`Level "${spec.name}" cannot be generated from seed ${spec.seed}`);
    return def;
  }),
];

// Campaign position drives guard speed, so a level plays the same when tested on its own.
LEVELS.forEach((def, i) => { def.index = i; });
