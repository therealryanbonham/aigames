// Transports. Every transport exposes send(obj), close() and calls onMessage(obj) / onClose(reason).
//  - solo:   simulation runs in a Web Worker in this tab (works offline and on GitHub Pages)
//  - host:   same worker, plus friends on the same network connect browser-to-browser over WebRTC
//  - guest:  connects to a host over WebRTC (codes are copied by hand, no outside servers)
//  - server: connects to the optional Node server over WebSocket (npm start)
import { makeLimiter } from './ratelimit.js';

import { encodeCode, decodeCode } from './signal.js';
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

// WebRTC with NO ICE servers: no STUN, no TURN, no signaling server. Players on the same
// network trade short codes by hand (see signal.js). Nothing is sent to any outside service.
const RTC_CONFIG = { iceServers: [], iceCandidatePoolSize: 0 };
const PAIR_WAIT_MS = 180000;   // how long an unused invite stays open
const CONNECT_WAIT_MS = 20000; // after the reply code is entered
const newPc = () => new RTCPeerConnection(RTC_CONFIG);
function gathered(pc) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const done = () => { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', check); resolve(); };
    const check = () => { if (pc.iceGatheringState === 'complete') done(); };
    const t = setTimeout(done, 4000);
    pc.addEventListener('icegatheringstatechange', check);
  });
}
export const p2pSupported = () => typeof RTCPeerConnection === 'function';

export async function hostTransport(name, code, handlers) {
  const worker = startWorker(code);
  const guests = new Map();  // cid -> RTCDataChannel
  const pending = new Set(); // invites that are not connected yet
  let n = 0;
  worker.onmessage = (ev) => {
    const { cid, data } = ev.data;
    if (cid === 'me') handlers.onMessage(parse(data));
    else { const c = guests.get(cid); if (c?.readyState === 'open') c.send(data); }
  };
  worker.onerror = (e) => handlers.onClose(`Simulation error: ${e.message}`);

  function attachGuest(dc, pc, cid, forget) {
    const limiter = makeLimiter(60, 120);
    let joined = false, flood = 0, gone = false;
    const floodTimer = setInterval(() => { flood = 0; }, 10000);
    const drop = () => {
      if (gone) return;
      gone = true;
      clearInterval(floodTimer);
      forget();
      guests.delete(cid);
      if (joined) worker.postMessage({ op: 'leave', cid });
      try { pc.close(); } catch { /* closed */ }
    };
    const kick = (msg) => {
      try { dc.send(JSON.stringify({ type: 'error', message: msg })); } catch { /* closed */ }
      setTimeout(drop, 300);
    };
    dc.onopen = () => {
      if (guests.size >= MAX_GUESTS) { kick('Game is full (4 players max).'); return; }
      pending.delete(pc);
      guests.set(cid, dc);
      handlers.onStatus?.('A friend connected. Waiting for them to join...');
    };
    dc.onmessage = (ev) => {
      const d = ev.data;
      if (!guests.has(cid) || typeof d !== 'string' || d.length > MAX_GUEST_MSG_BYTES) return;
      if (!limiter.take()) {
        if (++flood > MAX_GUEST_DROPS) kick('Disconnected: too many messages.');
        return;
      }
      let m;
      try { m = parse(d); } catch { return; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return;
      if (m.type === 'join') {
        if (joined) return; // one runner per connection
        joined = true;
        const nm = String(m.name ?? '').replace(/[^\w \-.]/g, '').trim().slice(0, 12) || 'Digger';
        worker.postMessage({ op: 'join', cid, name: nm });
      } else if (joined && (m.type === 'input' || m.type === 'dig' || m.type === 'pause')) {
        worker.postMessage({ op: 'msg', cid, data: { type: m.type, dx: m.dx, dy: m.dy, dir: m.dir } });
      }
    };
    dc.onclose = drop;
    dc.onerror = drop;
    pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) drop(); };
    return drop;
  }

  /** Step 1 for the host: make a code for one friend. Then call accept(replyCode). */
  async function createInvite() {
    if (guests.size + pending.size >= MAX_GUESTS) throw new Error('Game is full (4 players max).');
    const pc = newPc();
    pending.add(pc);
    const cid = 'g' + (++n);
    let timer = 0;
    const drop = attachGuest(pc.createDataChannel('vd', { ordered: true }), pc, cid, () => { clearTimeout(timer); pending.delete(pc); });
    const cancel = () => drop();
    try {
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      const offerCode = await encodeCode(pc.localDescription.sdp);
      timer = setTimeout(cancel, PAIR_WAIT_MS);
      let used = false;
      return {
        code: offerCode,
        cancel,
        async accept(replyCode) {
          if (used) throw new Error('This code was already used. Make a new one.');
          const sdp = await decodeCode(replyCode);
          used = true;
          clearTimeout(timer);
          timer = setTimeout(cancel, CONNECT_WAIT_MS);
          await pc.setRemoteDescription({ type: 'answer', sdp });
        },
      };
    } catch (err) { cancel(); throw err; }
  }

  worker.postMessage({ op: 'join', cid: 'me', name });
  return {
    mode: 'host', code, createInvite,
    send: (data) => worker.postMessage({ op: 'msg', cid: 'me', data }),
    close: () => { for (const pc of pending) pc.close(); for (const c of guests.values()) c.close(); worker.terminate(); },
  };
}

/** Guest: paste the host's code. Returns a reply code to send back, and a promise for the transport. */
export async function guestPair(name, hostCode, handlers) {
  const sdp = await decodeCode(hostCode);
  const pc = newPc();
  let timer = 0;
  const fail = (msg) => { clearTimeout(timer); try { pc.close(); } catch { /* closed */ } return new Error(msg); };
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await gathered(pc);
    const replyCode = await encodeCode(pc.localDescription.sdp);
    const ready = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(fail('Could not connect. Check that you are on the same Wi-Fi as the host.')), PAIR_WAIT_MS);
      let closed = false;
      pc.ondatachannel = (ev) => {
        const dc = ev.channel;
        if (dc.label !== 'vd') { dc.close(); return; }
        dc.onopen = () => {
          clearTimeout(timer);
          dc.send(JSON.stringify({ type: 'join', name }));
          resolve({
            mode: 'guest', code: '',
            send: (data) => { if (dc.readyState === 'open') dc.send(JSON.stringify(data)); },
            close: () => { closed = true; pc.close(); },
          });
        };
        dc.onmessage = (e) => { try { handlers.onMessage(parse(e.data)); } catch { /* bad message */ } };
        dc.onclose = () => { if (!closed) { closed = true; handlers.onClose('The host left the game.'); } };
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') reject(fail('Could not connect. Check that you are on the same Wi-Fi as the host.'));
      };
    });
    return { replyCode, ready, cancel: () => { clearTimeout(timer); pc.close(); } };
  } catch (err) { throw fail(err.message || 'That code does not work.'); }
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
