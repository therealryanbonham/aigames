// Runs the authoritative game simulation off the main thread (solo play and peer-to-peer hosting).
// Worker timers keep ticking when the host's tab is in the background.
import { Room, TICK_HZ } from './game/room.js';

let room = null;
const players = new Map(); // client id -> player
const clean = (s) => String(s ?? '').replace(/[^\w \-.]/g, '').trim().slice(0, 12) || 'Digger';

self.onmessage = (ev) => {
  const m = ev.data;
  if (m.op === 'init') {
    room = new Room(m.code || 'local', { startLevel: m.startLevel || 0 });
    setInterval(() => room.tick(1 / TICK_HZ), 1000 / TICK_HZ);
  } else if (m.op === 'join' && room) {
    if (players.has(m.cid)) return; // one runner per connection
    const p = room.addPlayer(clean(m.name), (msg, raw) => self.postMessage({ cid: m.cid, data: raw ? msg : JSON.stringify(msg) }));
    if (!p) self.postMessage({ cid: m.cid, data: JSON.stringify({ type: 'error', message: 'Game is full (4 players max).' }) });
    else players.set(m.cid, p);
  } else if (m.op === 'leave') {
    const p = players.get(m.cid);
    if (p) { room.removePlayer(p.id); players.delete(m.cid); }
  } else if (m.op === 'msg') {
    const p = players.get(m.cid);
    if (!p) return;
    const d = m.data;
    if (d.type === 'input') room.setInput(p, d.dx, d.dy);
    else if (d.type === 'dig') room.digRequest(p, d.dir);
    else if (d.type === 'pause') room.togglePause(p);
  }
};
