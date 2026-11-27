// Level analysis that understands digging, pits, doors and teleporters.
// It mirrors the server rules in game/world.js and game/room.js.

/** Edges {x, y, kind} out of (x, y). kind: move | dig | pit. Stepping onto a pad lands on its twin. */
export function edges(w, x, y, { dig = true } = {}) {
  const raw = w.moves(x, y).map(([nx, ny]) => ({ x: nx, y: ny, kind: 'move' }));
  const key = w.key(x, y);
  const isBrick = w.base[y]?.[x] === '#';
  if (isBrick && !w.holes.has(key)) {
    // we are inside a hole we dug: treat this brick as open
    w.holes.set(key, { x, y, age: 0 });
    for (const [nx, ny] of w.moves(x, y)) raw.push({ x: nx, y: ny, kind: 'move' });
    w.holes.delete(key);
  }
  const t = w.tile(x, y);
  const standing = (w.solid(x, y + 1) || isBrick) && t !== 'H' && t !== '-';
  if (dig && standing && !isBrick) {
    for (const d of [-1, 1]) {
      const tx = x + d;
      if (w.tile(tx, y) === ' ' && !w.gold.has(w.key(tx, y)) && !w.padAt(tx, y) &&
          w.base[y + 1]?.[tx] === '#' && !w.holes.has(w.key(tx, y + 1))) {
        raw.push({ x: tx, y: y + 1, kind: 'dig', dir: d });
      }
    }
  }
  if (dig && standing && t !== 'H' && t !== '-' && w.solid(x - 1, y) && w.solid(x + 1, y) && !w.solid(x, y - 1) && y > 0) {
    raw.push({ x, y: y - 1, kind: 'pit' });
  }
  return raw.map((e) => {
    if (e.kind !== 'move') return e;
    const [ax, ay] = w.arrive(e.x, e.y);
    return ax === e.x && ay === e.y ? e : { ...e, x: ax, y: ay, kind: 'tp', px: e.x, py: e.y };
  });
}

const inside = (w, x, y) => x >= 0 && y >= 0 && x < w.w && y < w.h;

export function reach(w, starts, opts) {
  const seen = new Set(starts.map(([x, y]) => w.key(x, y)));
  const q = [...starts];
  for (let i = 0; i < q.length; i++) {
    for (const e of edges(w, ...q[i], opts)) {
      const k = w.key(e.x, e.y);
      if (!seen.has(k) && inside(w, e.x, e.y)) { seen.add(k); q.push([e.x, e.y]); }
    }
  }
  return seen;
}

/** Shortest path (list of edges) from (sx,sy) to a cell satisfying isGoal; null if none. avoid: Set of keys. */
export function path(w, sx, sy, isGoal, avoid = null) {
  const start = w.key(sx, sy);
  const prev = new Map([[start, null]]);
  const q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (i > 0 && isGoal(x, y)) {
      const p = [];
      let k = w.key(x, y);
      while (prev.get(k)) { p.unshift(prev.get(k).edge); k = prev.get(k).from; }
      return p;
    }
    for (const e of edges(w, x, y)) {
      const k = w.key(e.x, e.y);
      if (prev.has(k) || !inside(w, e.x, e.y)) continue;
      if (avoid && (avoid.has(k) || (e.px !== undefined && avoid.has(w.key(e.px, e.py))))) continue;
      prev.set(k, { from: w.key(x, y), edge: { ...e, fx: x, fy: y } });
      q.push([e.x, e.y]);
    }
  }
  return null;
}

/** Simple runner bot: path to the nearest goal, dig/climb/teleport as needed, optionally dodge guards. */
export function makeBot(room, p, { dodge = false, seed = 0 } = {}) {
  let rs = seed * 9301 + 49297;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  const w = room.world;
  const doors = [];
  w.base.forEach((r, y) => r.forEach((c, x) => { if (c === 'D') doors.push(w.key(x, y)); }));
  const exitX = w.base[0].indexOf('S');
  return () => {
    if (!p.alive || p.fall) { room.setInput(p, 0, 0); return; }
    if (seed && rnd() < 0.2) return; // human-ish reaction lag: keep the previous input
    const saved = w.doorsOpen;
    if (room.keys > 0) w.doorsOpen = new Set([...saved, ...doors]);
    const cx = Math.round(p.x), cy = Math.round(p.y);
    const want = new Set();
    if (w.exitOn) want.add(w.key(exitX, 0));
    else {
      // each bot prefers a different region of the map, like real teammates splitting up
      const items = [...w.gold.values()];
      const lane = seed ? (seed % 4) : 0;
      const pref = items.filter((g) => Math.floor((g.x / w.w) * 4) === lane);
      for (const g of (lane && pref.length ? pref : items)) want.add(w.key(g.x, g.y));
      for (const k of w.keys.values()) want.add(w.key(k.x, k.y));
    }
    let avoid = null;
    if (dodge) {
      avoid = new Set();
      for (const g of room.guards) {
        if (g.trapped || g.spawnT > 0) continue;
        const gx = Math.round(g.x), gy = Math.round(g.y);
        for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) avoid.add(w.key(gx + dx, gy + dy));
      }
    }
    const goal = (x, y) => want.has(w.key(x, y));
    let pth = avoid ? path(w, cx, cy, goal, avoid) : path(w, cx, cy, goal);
    if (!pth && avoid) {
      // no safe route to a goal: retreat to the reachable cell farthest from every guard
      const danger = (x, y) => Math.min(...room.guards.map((g) => Math.abs(g.x - x) + Math.abs(g.y - y) * 2), 99);
      const near = new Set([...avoid].filter((k) => Math.abs((k % w.w) - cx) + Math.abs(((k / w.w) | 0) - cy) > 0));
      let best = null, bestD = danger(cx, cy);
      path(w, cx, cy, (x, y) => { const d = danger(x, y); if (d > bestD + 1) { bestD = d; best = [x, y]; } return false; }, near);
      if (best) pth = path(w, cx, cy, (x, y) => x === best[0] && y === best[1], near);
      if (!pth && p.inv > 0) pth = path(w, cx, cy, goal);
    }
    w.doorsOpen = saved;
    let input = { dx: 0, dy: 0 };
    const e = pth && pth[0];
    if (e) {
      if (e.kind === 'dig') {
        if (Math.abs(p.x - cx) < 0.1 && Math.abs(p.y - cy) < 0.05) room.digRequest(p, e.dir);
        else input = w.steer(p, { x: cx, y: cy });
      } else if (e.kind === 'pit') input = { dx: 0, dy: -1 };
      else if (e.kind === 'tp') input = w.steer(p, { x: e.px, y: e.py });
      else input = w.steer(p, { x: e.x, y: e.y });
    } else if (w.exitOn && cx === exitX) input = { dx: 0, dy: -1 };
    if (dodge && !e) {
      // nothing safe to do: run away from the nearest guard along the row
      const g = room.guards.find((q) => Math.abs(q.y - p.y) < 1 && Math.abs(q.x - p.x) < 3);
      if (g) input = { dx: g.x > p.x ? -1 : 1, dy: 0 };
    }
    // trap a guard approaching on the same row
    if (dodge) {
      const g = room.guards.find((q) => !q.trapped && Math.abs(q.y - p.y) < 0.2 && Math.abs(q.x - p.x) < 3.2 && Math.abs(q.x - p.x) > 1.2);
      if (g) room.digRequest(p, g.x > p.x ? 1 : -1);
    }
    room.setInput(p, input.dx, input.dy);
  };
}
