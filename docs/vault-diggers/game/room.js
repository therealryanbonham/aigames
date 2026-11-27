// Authoritative game simulation for one room. Pure ES module with no Node or DOM dependencies,
// so it runs on the Node server and inside the host's browser (GitHub Pages / peer-to-peer mode).
import { LEVELS } from './levels.js';
import { World, HOLE_OPEN } from './world.js';

export const TICK_HZ = 30;
export const MAX_PLAYERS = 4;
const COLORS = ['#3fb6ff', '#ffd23f', '#6bff7a', '#ff6bd6'];
const PLAYER_SPEED = { h: 5, v: 4 };
const DIG_COOLDOWN = 0.55;
const RESPAWN_TIME = 2.5;
const INVULN_TIME = 3;
const JOIN_INVULN_TIME = 5;
const SAFE_RADIUS = 7;        // guards closer than this to a fresh respawn are sent home
const GUARD_SPAWN_TIME = 1.2; // seconds a (re)spawning guard is harmless and fading in
const GUARD_TRAP_TIME = 3.5;
const ALARM_SPEED = 1.15;
const FAST_GUARD = 1.3;
const MAX_GUARD_SPEED = 4.6; // always slower than a runner (5 tiles/s)
const MAX_LIVES = 20;
const COUNTDOWN = 3;          // seconds of "3, 2, 1" before play starts or resumes
const PAUSE_COOLDOWN = 1;     // per-player: ignore pause toggles faster than this
export const MP_PAUSES = 3;   // multiplayer: pauses each runner may start per level (resuming is unlimited)

/** Shared life pool: 2 + 4 per runner (6 solo, 10 duo, 14 trio, 18 quad). */
export const livesFor = (players) => Math.min(MAX_LIVES, 2 + 4 * Math.max(1, players));
/** Guard speed by campaign position: +0.08 per level to level 10, then +0.02 per level. */
export const guardSpeedFor = (index) => 2.4 + Math.min(index, 9) * 0.08 + Math.max(0, index - 9) * 0.02;

/** Bigger maps take longer, so each level guarantees a larger minimum life pool: +1 per 400 cells over 600. */
export const sizeBonus = (def) => Math.max(0, Math.floor((def.w * def.h - 600) / 400));
export const minLivesFor = (def, players) => Math.min(MAX_LIVES, livesFor(players) + sizeBonus(def));

/** Guards in play: every base guard plus one extra ('E') guard per runner beyond the second. */
export const activeGuardCount = (world, players) =>
  world.guardSpawns.filter((s) => !s.extra).length +
  Math.min(world.guardSpawns.filter((s) => s.extra).length, Math.max(0, players - 2));

const r3 = (n) => Math.round(n * 1000) / 1000;

export class Room {
  /**
   * waitForStart: new levels begin held ('ready') until a runner presses a key. Tests turn it off.
   */
  constructor(code, { startLevel = 0, levels = LEVELS, waitForStart = true } = {}) {
    this.code = code;
    this.levels = levels;
    this.waitForStart = waitForStart;
    this.hold = null;     // null (running) | 'ready' | 'paused' | 'countdown'
    this.holdBy = '';
    this.holdT = 0;
    this.players = new Map();
    this.nextId = 1;
    this.lives = livesFor(1);
    this.peakPlayers = 0;
    this.status = 'playing';
    this.statusT = 0;
    this.events = [];
    this.loadLevel(startLevel);
  }

  get size() { return this.players.size; }

  // ---- membership -------------------------------------------------------
  addPlayer(name, send) {
    if (this.players.size >= MAX_PLAYERS) return null;
    const used = new Set([...this.players.values()].map((p) => p.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[0];
    const p = {
      id: this.nextId++, name, color, send,
      x: 0, y: 0, dir: 1, anim: 'idle', fall: false,
      alive: false, out: false, respawnT: 0, inv: 0, holeT: 0, digCd: 0, padLock: false,
      score: 0, gold: 0, deaths: 0, input: { dx: 0, dy: 0 },
    };
    this.players.set(p.id, p);
    // Extra lives only when the team reaches a new size this level, so leaving and
    // rejoining cannot farm lives.
    if (this.players.size > this.peakPlayers) {
      if (this.peakPlayers > 0) this.lives = Math.min(MAX_LIVES, this.lives + 4);
      this.peakPlayers = this.players.size;
    }
    this.syncGuardCount();
    this.spawn(p, JOIN_INVULN_TIME);
    p.send({ type: 'welcome', id: p.id, room: this.code, color, name });
    p.send(this.levelMessage());
    return p;
  }

  removePlayer(id) { this.players.delete(id); }

  levelMessage() {
    const d = this.def;
    return {
      type: 'level', index: this.levelIndex, total: this.levels.length, name: d.name, tip: d.tip || '',
      w: d.w, h: d.h, tiles: this.world.base.map((r) => r.join('')),
      pads: this.world.pads.map((q) => [q.x, q.y, q.id]),
    };
  }

  broadcast(msg) {
    const text = JSON.stringify(msg);
    for (const p of this.players.values()) p.send(text, true);
  }

  // ---- level flow -------------------------------------------------------
  loadLevel(i) {
    const n = this.levels.length;
    this.levelIndex = ((i % n) + n) % n;
    this.def = this.levels[this.levelIndex];
    this.world = new World(this.def);
    // Lives carried over are kept; the team never starts a level below this level's minimum.
    this.lives = Math.max(this.lives ?? 0, minLivesFor(this.def, Math.max(1, this.players.size)));
    this.status = 'playing';
    this.hold = this.waitForStart ? 'ready' : null;
    this.holdBy = '';
    this.holdT = 0;
    this.keys = 0;
    this.levelTime = 0;
    this.peakPlayers = this.players.size;
    this.baseSpeed = guardSpeedFor(this.def.index ?? this.levelIndex);
    this.guards = [];
    this.syncGuardCount();
    this.players.forEach((p) => {
      p.fall = false; p.out = false; p.gold = 0; p.deaths = 0; p.pausesUsed = 0;
      this.spawn(p);
    });
    if (this.players.size) this.broadcast(this.levelMessage());
  }

  /** Bring guards into play so the count matches the number of runners (never removes guards mid-level). */
  syncGuardCount() {
    const spawns = this.world.guardSpawns;
    const want = activeGuardCount(this.world, this.players.size || 1);
    const order = [...spawns.filter((s) => !s.extra), ...spawns.filter((s) => s.extra)];
    while (this.guards.length < want) {
      const s = order[this.guards.length];
      const g = {
        id: this.guards.length, x: s.x, y: s.y, home: s, dir: 1, anim: 'idle', fall: false,
        trapped: false, trapT: 0, thinkT: 0, next: null, type: s.type, padLock: false,
        spawnT: this.guards.length >= spawns.filter((q) => !q.extra).length && this.levelTime > 0 ? GUARD_SPAWN_TIME : 0,
        speed: this.baseSpeed * (s.type === 'F' ? FAST_GUARD : 1),
      };
      this.guards.push(g);
      if (g.spawnT) this.events.push({ e: 'gspawn', id: g.id, x: g.x, y: g.y });
    }
  }

  /** Place p at the spawn point farthest from guards; guards still too close are sent home. */
  spawn(p, invuln = INVULN_TIME) {
    const others = [...this.players.values()].filter((o) => o !== p && o.alive);
    const danger = (s) => this.guards.reduce((m, g) => Math.min(m, Math.hypot(g.x - s.x, g.y - s.y)), 99);
    const crowd = (s) => others.reduce((m, o) => Math.min(m, Math.hypot(o.x - s.x, o.y - s.y)), 99);
    let best = this.world.spawns[0], bestScore = -Infinity;
    for (const s of this.world.spawns) {
      // far from guards first, and never on top of a teammate who just respawned there
      const score = Math.min(danger(s), 12) * 10 + Math.min(crowd(s), 3) - (crowd(s) < 1 ? 200 : 0);
      if (score > bestScore) { bestScore = score; best = s; }
    }
    Object.assign(p, {
      x: best.x, y: best.y, fall: false, alive: true, out: false, inv: invuln, holeT: 0,
      anim: 'idle', padLock: true, input: { dx: 0, dy: 0 },
    });
    for (const g of this.guards) {
      if (Math.hypot(g.x - p.x, g.y - p.y) < SAFE_RADIUS) this.respawnGuard(g);
    }
  }

  killPlayer(p, cause = 'guard') {
    if (!p.alive) return;
    p.lastDeath = cause;
    p.alive = false;
    p.deaths++;
    this.events.push({ e: 'die', id: p.id, x: r3(p.x), y: r3(p.y), cause });
    if (this.lives > 0) { this.lives--; p.respawnT = RESPAWN_TIME; } else { p.out = true; }
  }

  // ---- input ------------------------------------------------------------
  setInput(p, dx, dy) {
    p.input.dx = Math.max(-1, Math.min(1, Math.trunc(Number(dx) || 0)));
    p.input.dy = Math.max(-1, Math.min(1, Math.trunc(Number(dy) || 0)));
    if (this.hold === 'ready' && (p.input.dx || p.input.dy)) this.beginCountdown(p);
  }

  /** Any runner can pause or resume for everyone. During 'ready' it starts the level. */
  togglePause(p) {
    if (this.status !== 'playing') return;
    const now = this.clock || 0;
    if (p.pauseAt !== undefined && now - p.pauseAt < PAUSE_COOLDOWN) return;
    p.pauseAt = now;
    const wantsPause = this.hold === null || this.hold === 'countdown';
    if (wantsPause && this.players.size > 1) {
      if ((p.pausesUsed || 0) >= MP_PAUSES) { this.events.push({ e: 'nopause', id: p.id }); return; }
      p.pausesUsed = (p.pausesUsed || 0) + 1;
    }
    if (this.hold === null) {
      this.hold = 'paused'; this.holdBy = p.name;
      this.events.push({ e: 'pause', id: p.id });
    } else if (this.hold === 'ready' || this.hold === 'paused') {
      this.beginCountdown(p);
    } else if (this.hold === 'countdown') {
      this.hold = 'paused'; this.holdBy = p.name; // re-pause during the countdown
      this.events.push({ e: 'pause', id: p.id });
    }
  }

  beginCountdown(p) {
    this.hold = 'countdown'; this.holdBy = p.name; this.holdT = COUNTDOWN;
    this.events.push({ e: 'resume', id: p.id });
  }

  digRequest(p, dir) {
    if (this.hold === 'ready') { this.beginCountdown(p); return; }
    if (!p.alive || this.status !== 'playing' || this.hold || p.digCd > 0) return;
    const d = dir < 0 ? -1 : 1;
    const hole = this.world.dig(p, d);
    if (hole) {
      p.digCd = DIG_COOLDOWN;
      p.dir = d;
      this.events.push({ e: 'dig', id: p.id, x: hole.x, y: hole.y });
    }
  }

  // ---- simulation -------------------------------------------------------
  tick(dt) {
    this.events = [];
    this.clock = (this.clock || 0) + dt;
    if (this.status === 'playing' && this.hold === 'countdown') {
      this.holdT -= dt;
      if (this.holdT <= 0) { this.hold = null; this.holdBy = ''; this.events.push({ e: 'go' }); }
    }
    if (this.status === 'playing' && !this.hold) this.simulate(dt);
    else if (this.status === 'playing') { /* held: the world is frozen */ }
    else {
      this.statusT -= dt;
      if (this.statusT <= 0) {
        if (this.status === 'complete') this.loadLevel(this.levelIndex + 1);
        else {
          // Game over: the team retries the same level with a fresh life pool.
          this.lives = 0; // loadLevel refills to this level's minimum
          this.players.forEach((p) => { p.score = Math.floor(p.score / 2); });
          this.loadLevel(this.levelIndex);
        }
      }
    }
    if (this.players.size) this.broadcast(this.snapshot());
  }

  simulate(dt) {
    const w = this.world;
    this.levelTime += dt;
    w.updatePads(dt);
    for (const p of this.players.values()) this.updatePlayer(p, dt);

    for (const hole of w.updateHoles(dt)) {
      for (const p of this.players.values()) {
        if (p.alive && Math.round(p.x) === hole.x && Math.round(p.y) === hole.y) this.killPlayer(p, 'crushed');
      }
      for (const g of this.guards) {
        if (Math.round(g.x) === hole.x && Math.round(g.y) === hole.y) {
          for (const p of this.players.values()) if (p.alive) p.score += 75; // team bonus for crushing a guard
          this.respawnGuard(g);
        }
      }
    }

    for (const g of this.guards) this.updateGuard(g, dt);

    for (const p of this.players.values()) {
      if (!p.alive || p.inv > 0) continue;
      for (const g of this.guards) {
        if (!g.trapped && !(g.spawnT > 0) && Math.hypot(g.x - p.x, g.y - p.y) < 0.6) { this.killPlayer(p); break; }
      }
    }

    if (w.exitOn) {
      const winner = [...this.players.values()].find((p) => p.alive && p.y <= 0.05);
      if (winner) {
        winner.score += 500;
        this.players.forEach((p) => { if (p !== winner) p.score += 200; });
        this.lives = Math.min(MAX_LIVES, this.lives + 1);
        this.status = 'complete';
        this.statusT = 5;
        this.events.push({ e: 'complete', id: winner.id, time: Math.round(this.levelTime) });
        return;
      }
    }
    if (this.players.size && [...this.players.values()].every((p) => !p.alive && p.out)) {
      this.status = 'gameover';
      this.statusT = 6;
      this.events.push({ e: 'gameover' });
    }
  }

  /** Teleport e if it is standing on a ready pad it did not just arrive on. Returns true on teleport. */
  tryPad(e, kind) {
    const w = this.world;
    const onPad = w.pads.find((q) => Math.abs(q.x - e.x) < 0.35 && Math.abs(q.y - e.y) < 0.35);
    if (!onPad) { e.padLock = false; return false; }
    if (e.padLock || e.fall || !w.padReady(onPad)) return false;
    const to = w.padPartner(onPad);
    if (!to) return false;
    w.usePad(onPad);
    this.events.push({ e: 'tp', kind, id: e.id, x: onPad.x, y: onPad.y, x2: to.x, y2: to.y });
    e.x = to.x; e.y = to.y; e.padLock = true; e.next = null;
    return true;
  }

  updatePlayer(p, dt) {
    const w = this.world;
    p.digCd = Math.max(0, p.digCd - dt);
    if (!p.alive) {
      if (!p.out && p.respawnT > 0) {
        p.respawnT -= dt;
        if (p.respawnT <= 0) this.spawn(p);
      }
      return;
    }
    p.inv = Math.max(0, p.inv - dt);

    // Pits (dug holes, vault floors): climb out after a short struggle.
    const cx = Math.round(p.x), cy = Math.round(p.y);
    const here = w.tile(cx, cy);
    const inPit = !p.fall && Math.abs(p.y - cy) < 0.05 && here !== 'H' && here !== '-' &&
      w.solid(cx, cy + 1) && w.solid(cx - 1, cy) && w.solid(cx + 1, cy) && !w.solid(cx, cy - 1);
    if (inPit) {
      p.holeT += dt;
      p.anim = 'idle';
      if (p.input.dy < 0 && p.holeT > 0.8) { p.y = cy - 1; p.x = cx; p.holeT = 0; }
      return;
    }
    p.holeT = 0;

    if (p.input.dx !== 0 && this.keys > 0 && !p.fall) {
      const dx = p.input.dx;
      if (w.tile(cx + dx, cy) === 'D' && Math.abs(p.y - cy) < 0.1 && Math.abs(p.x - cx) < 0.3) {
        w.doorsOpen.add(w.key(cx + dx, cy));
        this.keys--;
        this.events.push({ e: 'door', id: p.id, x: cx + dx, y: cy });
      }
    }

    w.step(p, p.input, dt, PLAYER_SPEED);
    this.tryPad(p, 'p');

    for (const [k, key] of w.keys) {
      if (Math.hypot(key.x - p.x, key.y - p.y) < 0.6) {
        w.keys.delete(k);
        this.keys++;
        p.score += 50;
        this.events.push({ e: 'key', id: p.id, x: key.x, y: key.y });
      }
    }

    for (const [k, g] of w.gold) {
      // Reach: same tile, or gold hanging directly overhead (e.g. on a rope above the floor).
      const dyp = p.y - g.y;
      if (Math.abs(p.x - g.x) < 0.6 && dyp > -0.6 && dyp < 1.1) {
        w.gold.delete(k);
        p.score += 100;
        p.gold++;
        this.events.push({ e: 'gold', id: p.id, x: g.x, y: g.y });
        if (w.gold.size === 0) { w.exitOn = true; this.events.push({ e: 'exit' }); }
      }
    }
  }

  /** Send a guard back to a guard spawn far from runners and not already occupied; it fades in. */
  respawnGuard(g) {
    const alive = [...this.players.values()].filter((p) => p.alive);
    let best = g.home, bestScore = -Infinity;
    for (const s of this.world.guardSpawns) {
      const near = alive.reduce((m, p) => Math.min(m, Math.hypot(p.x - s.x, p.y - s.y)), 99);
      const taken = this.guards.some((o) => o !== g && Math.hypot(o.x - s.x, o.y - s.y) < 2);
      const score = Math.min(near, 15) - (taken ? 100 : 0);
      if (score > bestScore) { bestScore = score; best = s; }
    }
    this.events.push({ e: 'gspawn', id: g.id, x: best.x, y: best.y, fx: r3(g.x), fy: r3(g.y) });
    Object.assign(g, {
      x: best.x, y: best.y, fall: false, trapped: false, trapT: 0, next: null, thinkT: 0,
      anim: 'idle', spawnT: GUARD_SPAWN_TIME, padLock: true,
    });
  }

  updateGuard(g, dt) {
    const w = this.world;
    if (g.spawnT > 0) { g.spawnT -= dt; return; }
    const cx = Math.round(g.x), cy = Math.round(g.y);

    if (g.trapped) {
      g.trapT += dt;
      if (!w.holeAt(cx, cy)) { this.respawnGuard(g); return; }
      if (g.trapT > GUARD_TRAP_TIME && !w.solid(cx, cy - 1)) {
        g.y = cy - 1; g.x = cx; g.trapped = false; g.next = null; g.thinkT = 0.4;
      }
      return;
    }

    // Think: chase the nearest living runner, routing around other guards.
    g.thinkT -= dt;
    const ex = g.next ? g.next.x - g.x : 0, ey = g.next ? g.next.y - g.y : 0;
    const arrived = !g.next || (Math.abs(ex) < 0.06 && Math.abs(ey) < 0.06);
    if ((arrived || g.thinkT <= 0) && !g.fall) {
      g.thinkT = 0.3;
      let target = null, bd = Infinity;
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const d = Math.abs(p.x - g.x) + Math.abs(p.y - g.y);
        if (d < bd) { bd = d; target = p; }
      }
      const blocked = new Set();
      for (const o of this.guards) {
        if (o === g || o.spawnT > 0) continue;
        blocked.add(w.key(Math.round(o.x), Math.round(o.y)));
        if (o.next) blocked.add(w.key(o.next.x, o.next.y));
      }
      g.next = target ? w.nextStep(cx, cy, Math.round(target.x), Math.round(target.y), blocked) : null;
    }

    const { dx, dy } = w.steer(g, g.next);
    const sp = Math.min(MAX_GUARD_SPEED, g.speed * (w.exitOn ? ALARM_SPEED : 1));
    w.step(g, { dx, dy }, dt, { h: sp, v: sp * 0.85 });
    this.tryPad(g, 'g');

    if (!g.fall && w.holeAt(Math.round(g.x), Math.round(g.y))) {
      g.trapped = true; g.trapT = 0; g.x = Math.round(g.x); g.y = Math.round(g.y); g.anim = 'idle';
      for (const p of this.players.values()) if (p.alive) p.score += 25;
    }
  }

  // ---- state out --------------------------------------------------------
  snapshot() {
    const w = this.world;
    return {
      type: 'state',
      lvl: this.levelIndex, status: this.status,
      hold: this.hold, holdBy: this.holdBy, holdT: Math.ceil(this.holdT), lives: this.lives, exit: w.exitOn, t: Math.round(this.levelTime),
      gold: [...w.gold.values()].map((g) => [g.x, g.y]),
      keyItems: [...w.keys.values()].map((k) => [k.x, k.y]),
      keys: this.keys,
      doors: [...w.doorsOpen].map((k) => [k % w.w, (k / w.w) | 0]),
      padsOff: [...w.padCd.keys()],
      holes: [...w.holes.values()].map((h) => [h.x, h.y, r3(h.age)]),
      holeOpen: HOLE_OPEN,
      players: [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, color: p.color, x: r3(p.x), y: r3(p.y), dir: p.dir,
        anim: p.anim, alive: p.alive, out: p.out, inv: p.inv > 0, score: p.score, gold: p.gold, deaths: p.deaths,
      })),
      guards: this.guards.map((g) => ({
        id: g.id, x: r3(g.x), y: r3(g.y), dir: g.dir, anim: g.anim, trapped: g.trapped, type: g.type,
        spawning: g.spawnT > 0,
      })),
      ev: this.events,
    };
  }
}
