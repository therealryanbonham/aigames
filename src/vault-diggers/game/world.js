// Grid world + movement physics shared by players and guards.
// Coordinates are tile units; an entity at (x, y) is centred on that point, y grows downward.
export const SOLID = new Set(['#', '=', 'D']);
export const HOLE_OPEN = 6; // seconds a dug hole stays open
export const FALL_SPEED = 9;
export const PAD_COOLDOWN = 2.5; // seconds a linked pad pair is offline after any use
const EPS = 1e-4;

export class World {
  constructor(def) {
    this.w = def.w;
    this.h = def.h;
    this.base = [];
    this.gold = new Map();
    this.spawns = [];
    this.guardSpawns = [];
    this.keys = new Map();
    this.pads = [];
    this.padCd = new Map(); // pad id -> seconds until ready
    this.doorsOpen = new Set();
    this.holes = new Map();
    this.exitOn = false;
    def.tiles.forEach((row, y) => {
      const r = [];
      for (let x = 0; x < this.w; x++) {
        const c = row[x] || ' ';
        if (c === '$') { this.gold.set(this.key(x, y), { x, y }); r.push(' '); }
        else if (c === '%') { this.gold.set(this.key(x, y), { x, y }); r.push('-'); }
        else if (c === '&') { this.gold.set(this.key(x, y), { x, y }); r.push('H'); }
        else if (c === 'P') { this.spawns.push({ x, y }); r.push(' '); }
        else if (c === 'G' || c === 'F' || c === 'E') { this.guardSpawns.push({ x, y, type: c === 'F' ? 'F' : 'G', extra: c === 'E' }); r.push(' '); }
        else if (c === 'k') { this.keys.set(this.key(x, y), { x, y }); r.push(' '); }
        else if (/[1-4]/.test(c)) { this.pads.push({ x, y, id: c }); r.push(' '); }
        else r.push(c);
      }
      this.base.push(r);
    });
  }

  key(x, y) { return y * this.w + x; }

  tile(x, y) {
    if (x < 0 || x >= this.w || y >= this.h) return '=';
    if (y < 0) return ' ';
    const c = this.base[y][x];
    if (c === 'S') return this.exitOn ? 'H' : ' ';
    if (c === '#' && this.holes.has(this.key(x, y))) return ' ';
    if (c === 'D' && this.doorsOpen.has(this.key(x, y))) return ' ';
    return c;
  }

  solid(x, y) { return SOLID.has(this.tile(x, y)); }

  padAt(x, y) { return this.pads.find((q) => q.x === x && q.y === y) || null; }
  padReady(pad) { return !(this.padCd.get(pad.id) > 0); }
  usePad(pad) { this.padCd.set(pad.id, PAD_COOLDOWN); }
  updatePads(dt) { for (const [id, t] of this.padCd) { if (t - dt <= 0) this.padCd.delete(id); else this.padCd.set(id, t - dt); } }
  /** Where an entity ends up after stepping onto (x, y): the twin pad if a ready pad is there. */
  arrive(x, y) {
    const pad = this.padAt(x, y);
    const to = pad && this.padReady(pad) && this.padPartner(pad);
    return to ? [to.x, to.y] : [x, y];
  }

  padPartner(pad) { return this.pads.find((o) => o.id === pad.id && (o.x !== pad.x || o.y !== pad.y)) || null; }

  holeAt(x, y) { return this.holes.get(this.key(x, y)) || null; }

  /** Advance holes; returns the holes that just refilled. */
  updateHoles(dt) {
    const closed = [];
    for (const [k, h] of this.holes) {
      h.age += dt;
      if (h.age >= HOLE_OPEN) { this.holes.delete(k); closed.push(h); }
    }
    return closed;
  }

  /** Try to dig the brick diagonally below `e` in direction dir (-1/1). */
  dig(e, dir) {
    if (e.fall) return false;
    const cx = Math.round(e.x), cy = Math.round(e.y);
    if (Math.abs(e.y - cy) > 0.1 || Math.abs(e.x - cx) > 0.3) return false;
    if (!this.solid(cx, cy + 1) || this.tile(cx, cy) === 'H' || this.tile(cx, cy) === '-') return false;
    const tx = cx + dir;
    if (this.tile(tx, cy) !== ' ' || this.gold.has(this.key(tx, cy))) return false;
    if (this.base[cy + 1]?.[tx] !== '#' || this.holes.has(this.key(tx, cy + 1))) return false;
    this.holes.set(this.key(tx, cy + 1), { x: tx, y: cy + 1, age: 0 });
    return { x: tx, y: cy + 1 };
  }

  /** Graph of cells an entity can move to from (x, y). Used by guard AI and level validation. */
  moves(x, y) {
    const t = this.tile(x, y);
    const below = this.tile(x, y + 1);
    const stable = t === 'H' || t === '-' || SOLID.has(below) || below === 'H';
    const out = [];
    if (!stable) {
      if (!SOLID.has(below)) out.push([x, y + 1]);
      return out;
    }
    if (!this.solid(x - 1, y)) out.push([x - 1, y]);
    if (!this.solid(x + 1, y)) out.push([x + 1, y]);
    if (t === 'H' && (this.tile(x, y - 1) === 'H' || this.tile(x, y - 1) === '-')) out.push([x, y - 1]);
    if ((t === 'H' || t === '-' || below === 'H') && !SOLID.has(below)) out.push([x, y + 1]);
    return out;
  }

  /**
   * Next cell on a shortest path from (sx,sy) toward (tx,ty), or toward the closest reachable cell.
   * Ready teleporter pads are followed (stepping on one moves you to its twin). Cells in `blocked`
   * (other guards) are avoided so guards queue up behind each other instead of merging.
   */
  nextStep(sx, sy, tx, ty, blocked = null) {
    const { w, h } = this;
    if (sx === tx && sy === ty) return null;
    const prev = new Int32Array(w * h).fill(-2);
    const via = new Int32Array(w * h).fill(-1); // pad cell stepped on to reach this cell
    const start = sy * w + sx;
    prev[start] = -1;
    const queue = [start];
    let best = start, bestD = Math.abs(sx - tx) + Math.abs(sy - ty) * 1.5;
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i];
      const x = n % w, y = (n / w) | 0;
      const d = Math.abs(x - tx) + Math.abs(y - ty) * 1.5;
      if (d < bestD) { bestD = d; best = n; }
      if (x === tx && y === ty) { best = n; break; }
      for (const [mx, my] of this.moves(x, y)) {
        if (mx < 0 || mx >= w || my < 0 || my >= h) continue;
        const mk = my * w + mx;
        if (blocked && blocked.has(mk)) continue;
        const [nx, ny] = this.arrive(mx, my);
        const k = ny * w + nx;
        if (prev[k] !== -2) continue;
        prev[k] = n;
        if (k !== mk) via[k] = mk;
        queue.push(k);
      }
    }
    if (best === start) return null;
    let n = best;
    while (prev[n] !== start) n = prev[n];
    const stepCell = via[n] >= 0 ? via[n] : n;
    return { x: stepCell % w, y: (stepCell / w) | 0 };
  }

  /** Convert a target cell into a movement input for e (shared by guards and test bots). */
  steer(e, next) {
    if (!next) return { dx: 0, dy: 0 };
    const cx = Math.round(e.x), cy = Math.round(e.y);
    const ex = next.x - e.x, ey = next.y - e.y;
    let dx = Math.abs(ex) > 0.06 ? Math.sign(ex) : 0;
    let dy = Math.abs(ey) > 0.06 ? Math.sign(ey) : 0;
    if (dx && dy) {
      // Same row as target: walk (physics snaps y). Same column: climb. Otherwise ladder wins.
      if (next.y === cy) dy = 0;
      else if (next.x === cx) dx = 0;
      else if (this.tile(cx, cy) === 'H') dx = 0;
      else dy = 0;
    }
    return { dx, dy };
  }

  /**
   * Move entity e for dt seconds. input = {dx, dy} in -1..1. spd = {h, v} tiles/s.
   * Sets e.anim to one of idle | walk | climb | rope | fall.
   */
  step(e, input, dt, spd) {
    const { dx, dy } = input;
    const cx = Math.round(e.x), cy = Math.round(e.y);
    const here = this.tile(cx, cy);
    const below = this.tile(cx, cy + 1);
    const onLadder = here === 'H';
    const onRope = here === '-' && Math.abs(e.y - cy) < 0.3;
    const supported = SOLID.has(below) || below === 'H';
    e.anim = 'idle';

    // Falling
    if (e.fall || (!onLadder && !onRope && !supported)) {
      e.fall = true;
      e.anim = 'fall';
      e.x += (cx - e.x) * Math.min(1, 15 * dt);
      const fx = Math.round(e.x);
      const ny = e.y + FALL_SPEED * dt;
      for (let j = Math.ceil(e.y - EPS); j <= ny; j++) {
        const t = this.tile(fx, j);
        const stop = (j > e.y + EPS && (t === 'H' || t === '-')) || SOLID.has(this.tile(fx, j + 1));
        if (stop) { e.y = j; e.fall = false; return; }
      }
      e.y = ny;
      return;
    }

    const moved0x = e.x, moved0y = e.y;

    // Between the top rung of a ladder and the rope just above it: keep climbing either way.
    if (here === '-' && e.y > cy + 1e-6 && below === 'H') {
      e.x += (cx - e.x) * Math.min(1, 14 * dt);
      if (dy < 0 || dx !== 0) e.y = Math.max(cy, e.y - spd.v * dt);   // up (or sideways: finish onto the rope)
      else if (dy > 0) e.y = Math.min(cy + 1, e.y + spd.v * dt);
      e.anim = e.y !== moved0y ? 'climb' : 'idle';
      return;
    }

    // Vertical movement
    if (dy < 0 && onLadder) {
      let ny = e.y - spd.v * dt;
      const above = this.tile(cx, cy - 1);
      if (above === '-') ny = Math.max(ny, cy - 1);          // climb up onto a rope above the ladder
      else if (above !== 'H' && ny < cy) ny = cy;           // otherwise stop at the top rung
      e.y = ny;
      e.x += (cx - e.x) * Math.min(1, 14 * dt);
      if (ny !== moved0y) e.anim = 'climb';
      return;
    }
    if (dy > 0) {
      if (onRope) { e.fall = true; e.y = cy + 0.31; e.anim = 'fall'; return; }
      if (onLadder || below === 'H') {
        let ny = e.y + spd.v * dt;
        if (below !== 'H' && SOLID.has(below) && ny > cy) ny = cy;
        e.y = ny;
        e.x += (cx - e.x) * Math.min(1, 14 * dt);
        if (ny !== moved0y) e.anim = 'climb';
        return;
      }
    }

    // Horizontal movement (from mid-rung on a ladder, first glide to the nearest row)
    if (dx !== 0 && onLadder && Math.abs(e.y - cy) >= 0.3) {
      e.y += Math.sign(cy - e.y) * Math.min(Math.abs(cy - e.y), spd.v * dt);
      e.anim = 'climb';
      return;
    }
    if (dx !== 0 && Math.abs(e.y - cy) < 0.3) {
      e.y = cy;
      let nx = e.x + dx * spd.h * dt;
      if (this.solid(cx + dx, cy)) {
        nx = dx > 0 ? Math.min(nx, Math.max(e.x, cx)) : Math.max(nx, Math.min(e.x, cx));
      }
      e.x = nx;
      e.dir = dx;
      if (nx !== moved0x) e.anim = onRope ? 'rope' : 'walk';
      if (onRope) e.anim = nx !== moved0x ? 'rope' : 'ropeidle';
    } else if (onRope) {
      e.anim = 'ropeidle';
    } else if (!onLadder && Math.abs(e.y - cy) < 0.3) {
      e.y = cy;
    }
  }
}
