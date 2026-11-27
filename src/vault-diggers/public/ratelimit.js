// Token bucket: allows `rate` messages per second with bursts up to `burst`.
// Shared by the Node server and the peer-to-peer host.
export function makeLimiter(rate = 60, burst = 120, now = () => Date.now()) {
  let tokens = burst, last = now(), dropped = 0;
  return {
    /** true if the message may be processed */
    take() {
      const t = now();
      tokens = Math.min(burst, tokens + ((t - last) / 1000) * rate);
      last = t;
      if (tokens >= 1) { tokens--; return true; }
      dropped++;
      return false;
    },
    /** messages dropped since the last call (resets the counter) */
    dropped() { const d = dropped; dropped = 0; return d; },
  };
}
