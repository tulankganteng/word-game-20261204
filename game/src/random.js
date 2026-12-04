// Seeded random numbers (mulberry32): the same seed always rains the same letters,
// so a screenshot staged with ?seed=N looks the same every time it is taken.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(this.next() * n);
    },
    /** One item from an array. */
    pick(items) {
      return items[this.int(items.length)];
    },
    /** One key from a weights object, in proportion to its weight. */
    weighted(weights) {
      const entries = Object.entries(weights);
      let total = 0;
      for (const [, w] of entries) total += w;
      let roll = this.next() * total;
      for (const [key, w] of entries) {
        roll -= w;
        if (roll <= 0) return key;
      }
      return entries[entries.length - 1][0];
    },
  };
}
