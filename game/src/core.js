// CALIBER core helpers: seeded randomness and small numeric utilities.
// A run is fully described by its seed, so every shuffle and draft replays.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const REDLINE = 5;      // torque 5-6: overclocked, snapback risk
export const TORQUE_MAX = 6;
export function isRedline(torque) { return torque >= REDLINE; }
