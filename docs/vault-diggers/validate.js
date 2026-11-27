// Validates every message a client receives before it is rendered.
// In peer-to-peer mode the game state comes from another player's browser (the host), so it is
// untrusted: any field may have the wrong type, be oversized, or contain markup.
// Returns a clean copy with only the expected fields, or null to drop the message.

export const LIMITS = { maxW: 64, maxH: 40, maxPlayers: 4, maxGuards: 32, maxEvents: 40, nameLen: 12, textLen: 160 };

const COLOR_RE = /^#[0-9a-f]{6}$/i;
const TILE_RE = /^[ #=H\-S$%&PGFEkD1-4]*$/;
const ANIMS = new Set(['idle', 'walk', 'climb', 'rope', 'ropeidle', 'fall']);
const EVENTS = new Set(['gold', 'dig', 'die', 'exit', 'complete', 'key', 'door', 'tp', 'gspawn', 'gameover', 'pause', 'resume', 'go', 'nopause']);
const HOLDS = new Set(['ready', 'paused', 'countdown']);
const STATUS = new Set(['playing', 'complete', 'gameover']);

const num = (v, min = -1e6, max = 1e6, dflt = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};
const int = (v, min, max, dflt = 0) => Math.trunc(num(v, min, max, dflt));
const str = (v, len) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, len);
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
// Names use the same character set the server and host enforce on join.
const name = (v) => str(v, 64).replace(/[^\w \-.]/g, '').trim().slice(0, LIMITS.nameLen);
const color = (v) => (typeof v === 'string' && COLOR_RE.test(v) ? v : '#cccccc');
const cells = (v, max) => arr(v, max).filter(Array.isArray).map((c) => [int(c[0], 0, LIMITS.maxW), int(c[1], 0, LIMITS.maxH)]);

export function validateMessage(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  switch (m.type) {
    case 'welcome':
      return { type: 'welcome', id: int(m.id, 0, 1e9), room: str(m.room, 16), color: color(m.color), name: name(m.name) };
    case 'error':
      return { type: 'error', message: str(m.message, LIMITS.textLen) || 'Error' };
    case 'level': {
      const w = int(m.w, 4, LIMITS.maxW, 0), h = int(m.h, 4, LIMITS.maxH, 0);
      if (w !== Number(m.w) || h !== Number(m.h)) return null;
      if (!Array.isArray(m.tiles) || m.tiles.length !== h) return null;
      if (!m.tiles.every((r) => typeof r === 'string' && r.length === w && TILE_RE.test(r))) return null;
      return {
        type: 'level', w, h, tiles: m.tiles.slice(),
        index: int(m.index, 0, 999), total: int(m.total, 1, 999, 1),
        name: str(m.name, 40), tip: str(m.tip, LIMITS.textLen),
        pads: arr(m.pads, 16).filter((p) => Array.isArray(p) && /^[1-4]$/.test(String(p[2])))
          .map((p) => [int(p[0], 0, w - 1), int(p[1], 0, h - 1), String(p[2])]),
      };
    }
    case 'state': {
      const players = arr(m.players, LIMITS.maxPlayers).filter((p) => p && typeof p === 'object').map((p) => ({
        id: int(p.id, 0, 1e9), name: name(p.name), color: color(p.color),
        x: num(p.x, -2, LIMITS.maxW + 2), y: num(p.y, -2, LIMITS.maxH + 2), dir: p.dir < 0 ? -1 : 1,
        anim: ANIMS.has(p.anim) ? p.anim : 'idle', alive: !!p.alive, out: !!p.out, inv: !!p.inv,
        score: int(p.score, 0, 1e9), gold: int(p.gold, 0, 9999), deaths: int(p.deaths, 0, 9999),
      }));
      const guards = arr(m.guards, LIMITS.maxGuards).filter((g) => g && typeof g === 'object').map((g) => ({
        id: int(g.id, 0, 999), x: num(g.x, -2, LIMITS.maxW + 2), y: num(g.y, -2, LIMITS.maxH + 2), dir: g.dir < 0 ? -1 : 1,
        anim: ANIMS.has(g.anim) ? g.anim : 'idle', trapped: !!g.trapped, type: g.type === 'F' ? 'F' : 'G', spawning: !!g.spawning,
      }));
      const ev = arr(m.ev, LIMITS.maxEvents).filter((e) => e && typeof e === 'object' && EVENTS.has(e.e)).map((e) => {
        const out = { e: e.e, id: int(e.id, 0, 1e9), x: num(e.x, -2, LIMITS.maxW + 2), y: num(e.y, -2, LIMITS.maxH + 2) };
        if (e.x2 !== undefined) { out.x2 = num(e.x2, -2, LIMITS.maxW + 2); out.y2 = num(e.y2, -2, LIMITS.maxH + 2); }
        if (e.fx !== undefined) { out.fx = num(e.fx, -2, LIMITS.maxW + 2); out.fy = num(e.fy, -2, LIMITS.maxH + 2); }
        if (e.kind !== undefined) out.kind = e.kind === 'g' ? 'g' : 'p';
        if (e.cause !== undefined) out.cause = e.cause === 'crushed' ? 'crushed' : 'guard';
        if (e.time !== undefined) out.time = int(e.time, 0, 1e6);
        return out;
      });
      return {
        type: 'state', lvl: int(m.lvl, 0, 999), status: STATUS.has(m.status) ? m.status : 'playing',
        hold: HOLDS.has(m.hold) ? m.hold : null, holdBy: name(m.holdBy), holdT: int(m.holdT, 0, 9),
        lives: int(m.lives, 0, 99), exit: !!m.exit, t: int(m.t, 0, 1e6), keys: int(m.keys, 0, 99),
        gold: cells(m.gold, LIMITS.maxW * LIMITS.maxH), keyItems: cells(m.keyItems, 64), doors: cells(m.doors, 64),
        padsOff: arr(m.padsOff, 8).map((v) => str(v, 1)).filter((v) => /^[1-4]$/.test(v)),
        holes: arr(m.holes, 256).filter(Array.isArray).map((h) => [int(h[0], 0, LIMITS.maxW), int(h[1], 0, LIMITS.maxH), num(h[2], 0, 60)]),
        holeOpen: num(m.holeOpen, 1, 60, 6),
        players, guards, ev,
      };
    }
    default:
      return null;
  }
}
