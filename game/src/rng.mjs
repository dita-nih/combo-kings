// Seeded randomness for COMBO KINGS. Every shuffle and draw in the game flows
// through one mulberry32 stream so a run seed fully determines a run.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// The Daily Seed mode takes a fixed day number from 1 to 30, so every player
// who picks the same day faces the same tower, shuffles and shop offers.
export function dailySeedFor(day) {
  const d = Math.min(30, Math.max(1, Math.floor(day) || 1));
  return hashSeed(`combo-kings-daily-${d}`);
}

export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function intBetween(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}
