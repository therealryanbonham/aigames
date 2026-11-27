// Transports. Every transport exposes send(obj), close() and calls onMessage(obj) / onClose(reason).
//  - solo:   simulation runs in a Web Worker in this tab (works offline and on GitHub Pages)
//  - host:   same worker, plus guests connect browser-to-browser over WebRTC (PeerJS)
//  - guest:  connects to a host over WebRTC
//  - server: connects to the optional Node server over WebSocket (npm start)
import { makeLimiter } from './ratelimit.js';

const PEER_PREFIX = 'vaultdiggers-v1-';
const MAX_GUEST_MSG_BYTES = 512;   // inputs are ~40 bytes
const MAX_GUEST_DROPS = 600;       // close a guest that floods this many messages in 10 s
const MAX_GUESTS = 3;

export const randomCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
};

/** Is the Node server (npm start) serving this page? On GitHub Pages this is false. */
export async function serverAvailable() {
  try {
    const r = await fetch('./healthz', { cache: 'no-store' });
    return r.ok && (await r.text()).trim() === 'vault-diggers';
  } catch { return false; }
}

const parse = (d) => (typeof d === 'string' ? JSON.parse(d) : d);

function startWorker(code) {
  const worker = new Worker(new URL('./sim-worker.js', import.meta.url), { type: 'module' });
  worker.postMessage({ op: 'init', code });
  return worker;
}

export function soloTransport(name, handlers) {
  const worker = startWorker('solo');
  worker.onmessage = (ev) => handlers.onMessage(parse(ev.data.data));
  worker.onerror = (e) => handlers.onClose(`Simulation error: ${e.message}`);
  worker.postMessage({ op: 'join', cid: 'me', name });
  return {
    mode: 'solo',
    send: (data) => worker.postMessage({ op: 'msg', cid: 'me', data }),
    close: () => worker.terminate(),
  };
}

function loadPeerJs() {
  if (window.Peer) return Promise.resolve(window.Peer);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/peerjs/peerjs.min.js', import.meta.url).href;
    s.onload = () => resolve(window.Peer);
    s.onerror = () => reject(new Error('Could not load PeerJS.'));
    document.head.appendChild(s);
  });
}

const peerError = (err) => {
  const t = err?.type;
  if (t === 'peer-unavailable') return 'No game with that code. Check the code, or ask the host to keep their tab open.';
  if (t === 'unavailable-id') return 'That room code is already in use. Try again.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error') return 'Could not reach the matchmaking service. Check your connection.';
  if (t === 'browser-incompatible') return 'This browser does not support peer-to-peer play.';
  return err?.message || String(err);
};

export async function hostTransport(name, code, handlers) {
  const Peer = await loadPeerJs();
  const worker = startWorker(code);
  const guests = new Map(); // cid -> DataConnection
  let n = 0;
  const peer = new Peer(PEER_PREFIX + code, { debug: 0 });

  worker.onmessage = (ev) => {
    const { cid, data } = ev.data;
    if (cid === 'me') handlers.onMessage(parse(data));
    else { const c = guests.get(cid); if (c?.open) c.send(data); }
  };
  worker.onerror = (e) => handlers.onClose(`Simulation error: ${e.message}`);

  await new Promise((resolve, reject) => {
    peer.on('open', resolve);
    peer.on('error', (err) => reject(new Error(peerError(err))));
  });
  peer.on('error', (err) => handlers.onStatus?.(peerError(err)));
  peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
  peer.on('connection', (conn) => {
    const cid = 'g' + (++n);
    const limiter = makeLimiter(60, 120);
    let joined = false, flood = 0;
    const floodTimer = setInterval(() => { flood = 0; }, 10000);
    const kick = (msg) => {
      try { conn.send(JSON.stringify({ type: 'error', message: msg })); } catch { /* closed */ }
      setTimeout(() => conn.close(), 300);
    };
    conn.on('open', () => {
      if (guests.size >= MAX_GUESTS) { kick('Game is full (4 players max).'); return; }
      guests.set(cid, conn);
    });
    conn.on('data', (d) => {
      if (!guests.has(cid)) return;
      if (!limiter.take()) {
        if (++flood > MAX_GUEST_DROPS) kick('Disconnected: too many messages.');
        return;
      }
      let m;
      try { m = parse(d); } catch { return; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return;
      if (JSON.stringify(m).length > MAX_GUEST_MSG_BYTES) return;
      if (m.type === 'join') {
        if (joined) return; // one runner per connection
        joined = true;
        const nm = String(m.name ?? '').replace(/[^\w \-.]/g, '').trim().slice(0, 12) || 'Digger';
        worker.postMessage({ op: 'join', cid, name: nm });
      } else if (joined && (m.type === 'input' || m.type === 'dig' || m.type === 'pause')) {
        worker.postMessage({ op: 'msg', cid, data: { type: m.type, dx: m.dx, dy: m.dy, dir: m.dir } });
      }
    });
    conn.on('close', () => {
      clearInterval(floodTimer);
      guests.delete(cid);
      if (joined) worker.postMessage({ op: 'leave', cid });
    });
    conn.on('error', () => conn.close());
  });

  worker.postMessage({ op: 'join', cid: 'me', name });
  return {
    mode: 'host', code,
    send: (data) => worker.postMessage({ op: 'msg', cid: 'me', data }),
    close: () => { peer.destroy(); worker.terminate(); },
  };
}

export async function guestTransport(name, code, handlers) {
  const Peer = await loadPeerJs();
  const peer = new Peer({ debug: 0 });
  await new Promise((resolve, reject) => {
    peer.on('open', resolve);
    peer.on('error', (err) => reject(new Error(peerError(err))));
  });
  const conn = peer.connect(PEER_PREFIX + code.toUpperCase(), { reliable: true, serialization: 'json' });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Timed out connecting to the host.')), 15000);
    conn.on('open', () => { clearTimeout(t); resolve(); });
    peer.on('error', (err) => { clearTimeout(t); reject(new Error(peerError(err))); });
  });
  let closed = false;
  conn.on('data', (d) => handlers.onMessage(parse(d)));
  conn.on('close', () => { if (!closed) handlers.onClose('The host left the game.'); });
  conn.send({ type: 'join', name });
  return {
    mode: 'guest', code,
    send: (data) => { if (conn.open) conn.send(data); },
    close: () => { closed = true; peer.destroy(); },
  };
}

export function serverTransport(name, room, handlers) {
  return new Promise((resolve, reject) => {
    const url = new URL('./ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(url);
    let opened = false, closed = false;
    ws.onopen = () => {
      opened = true;
      ws.send(JSON.stringify({ type: 'join', name, room }));
      resolve({
        mode: 'server', code: room,
        send: (data) => { if (ws.readyState === 1) ws.send(JSON.stringify(data)); },
        close: () => { closed = true; ws.close(); },
      });
    };
    ws.onmessage = (ev) => handlers.onMessage(JSON.parse(ev.data));
    ws.onclose = () => { if (!opened) reject(new Error('Could not reach the game server.')); else if (!closed) handlers.onClose('Disconnected from server.'); };
  });
}
