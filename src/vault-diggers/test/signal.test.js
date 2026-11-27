import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeCode, decodeCode, cleanSdp, isLocalAddress } from '../public/signal.js';

const sdp = (cand = 'a=candidate:1 1 udp 2113937151 192.168.1.5 54321 typ host generation 0') => [
  'v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0',
  'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=ice-ufrag:abcd', 'a=ice-pwd:0123456789012345678901', 'a=fingerprint:sha-256 AA:BB', cand, '',
].join('\r\n');

test('a code round-trips and survives whitespace from copy and paste', async () => {
  const code = await encodeCode(sdp());
  assert.match(code, /^[01]\.[A-Za-z0-9_-]+$/);
  assert.ok(code.length < 700, `code is ${code.length} chars`);
  const back = await decodeCode(` ${code.slice(0, 20)}\n${code.slice(20)} `);
  assert.equal(back, sdp());
});
test('only local-network addresses are allowed', () => {
  for (const a of ['192.168.1.5', '10.0.0.2', '172.16.4.4', '169.254.1.1', 'abc-123.local', 'fe80::1', 'fd12::5']) assert.ok(isLocalAddress(a), a);
  for (const a of ['8.8.8.8', '172.32.0.1', '1.2.3.4.5', 'example.com', '2001:db8::1', '192.168.1.5.evil.com']) assert.ok(!isLocalAddress(a), a);
});
test('public, relay and tcp candidates are dropped', () => {
  const mixed = sdp('a=candidate:1 1 udp 2113937151 192.168.1.5 5000 typ host\r\na=candidate:2 1 udp 1 8.8.8.8 5000 typ srflx raddr 0.0.0.0 rport 0\r\na=candidate:3 1 udp 1 1.2.3.4 5000 typ host\r\na=candidate:4 1 tcp 1 192.168.1.5 9 typ host');
  const out = cleanSdp(mixed);
  assert.equal(out.match(/a=candidate:/g).length, 1);
  assert.ok(!out.includes('8.8.8.8') && !out.includes('1.2.3.4'));
});
test('a code with no local address is refused', () => {
  assert.throws(() => cleanSdp(sdp('a=candidate:1 1 udp 1 8.8.8.8 5000 typ host')), /same Wi-Fi/);
});
test('audio or video lines and junk are refused', () => {
  assert.throws(() => cleanSdp(sdp().replace('m=application', 'm=video')));
  assert.throws(() => cleanSdp(sdp() + 'm=audio 9 RTP/AVP 0\r\n'));
  assert.throws(() => cleanSdp('hello'));
  assert.throws(() => cleanSdp(sdp() + '\u0000'));
  assert.throws(() => cleanSdp('v=0\r\n'.repeat(5000)));
});
test('bad or oversized pasted text is refused', async () => {
  for (const t of ['', 'hello world', '1.', '2.abc', '1.!!!!', '1.' + 'A'.repeat(5000), '1.AAAA']) await assert.rejects(decodeCode(t), /code/i, t.slice(0, 12));
});
test('a decompression bomb is refused', async () => {
  const big = new Blob([new Uint8Array(1_000_000)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(big).arrayBuffer());
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  const code = '1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await assert.rejects(decodeCode(code), /code/i);
});
