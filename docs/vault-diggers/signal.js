// Copy-and-paste pairing for peer-to-peer play. No signaling server and no STUN server are used.
// A "code" is a WebRTC session description, compressed and turned into plain text.
// Pasted codes come from another person, so they are checked before the browser sees them.
const MAX_CODE_CHARS = 4000;   // pasted text
const MAX_SDP_BYTES = 8192;    // after decompressing (stops zip bombs)

const toB64Url = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (text) => {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

async function pipe(bytes, stream, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { reader.cancel(); throw new Error('That code is too big.'); }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// Only local-network addresses are allowed, so a pasted code can not point the browser at a stranger.
const PRIVATE_V4 = /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;
export function isLocalAddress(addr) {
  const a = String(addr).toLowerCase();
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.local$/.test(a)) return true; // mDNS name
  if (PRIVATE_V4.test(a)) return /^\d+\.\d+\.\d+\.\d+$/.test(a);
  return /^(fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:)/.test(a) && /^[0-9a-f:]+$/.test(a);
}

/** Returns a cleaned SDP string, or throws an Error with a kid-friendly message. */
export function cleanSdp(sdp) {
  if (typeof sdp !== 'string' || sdp.length > MAX_SDP_BYTES) throw new Error('That code does not work.');
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(sdp)) throw new Error('That code does not work.');
  const lines = sdp.split(/\r?\n/).filter((l) => l !== '');
  if (lines[0] !== 'v=0') throw new Error('That code does not work.');
  const media = lines.filter((l) => l.startsWith('m='));
  if (media.length !== 1 || !media[0].startsWith('m=application ')) throw new Error('That code does not work.');
  if (lines.some((l) => /^a=(fingerprint|ice-ufrag|ice-pwd)/.test(l)) === false) throw new Error('That code does not work.');
  let candidates = 0;
  const kept = [];
  for (const l of lines) {
    if (l.startsWith('a=candidate:')) {
      const p = l.slice(2).split(' ');
      // candidate:<id> <component> <proto> <priority> <address> <port> typ <type>
      const ok = p.length >= 8 && p[2].toLowerCase() === 'udp' && p[6] === 'typ' && p[7] === 'host' && isLocalAddress(p[4]) && /^\d+$/.test(p[5]);
      if (!ok) continue;
      candidates++;
    }
    kept.push(l);
  }
  if (!candidates) throw new Error('No local network address was found. Both players must be on the same Wi-Fi.');
  return kept.join('\r\n') + '\r\n';
}

export async function encodeCode(sdp) {
  const raw = new TextEncoder().encode(sdp);
  if (typeof CompressionStream === 'function') return '1.' + toB64Url(await pipe(raw, new CompressionStream('deflate-raw'), MAX_SDP_BYTES));
  return '0.' + toB64Url(raw);
}

export async function decodeCode(text) {
  const t = String(text ?? '').replace(/\s+/g, '');
  if (!t || t.length > MAX_CODE_CHARS || !/^[01]\.[A-Za-z0-9_-]+$/.test(t)) throw new Error('That code does not look right. Copy all of it.');
  let bytes;
  try {
    bytes = fromB64Url(t.slice(2));
    if (t[0] === '1') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_SDP_BYTES);
    else if (bytes.length > MAX_SDP_BYTES) throw new Error('big');
  } catch { throw new Error('That code does not look right. Copy all of it.'); }
  return cleanSdp(new TextDecoder().decode(bytes));
}
