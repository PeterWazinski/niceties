/** Seeded random numbers (mulberry32), so that runs and tests are reproducible. */
/** @import { Rng } from "./types" */

/** @param {number} seed also accepts a value returned by `getState` @returns {Rng} */
export function createRng(seed) {
  let a = seed >>> 0;

  function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** Integer in [0, n). @param {number} n */
    int: (n) => Math.floor(next() * n),
    /**
     * In-place Fisher-Yates shuffle.
     * @template T
     * @param {T[]} array
     * @returns {T[]} the same array
     */
    shuffle(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    },
    /** `createRng(getState())` continues the sequence. */
    getState: () => a,
  };
}
