/** Points and ranking (PRD 3.7). */

/** @param {number} bid @param {number} won */
export function roundPoints(bid, won) {
  return bid === won ? 20 + 10 * won : -10 * Math.abs(bid - won);
}

/**
 * Highest score first; equal scores share a rank, and the next rank is skipped.
 * @param {readonly number[]} totals one score per player
 * @returns {{ player: number, score: number, rank: number }[]}
 */
export function ranking(totals) {
  const sorted = totals.map((score, player) => ({ player, score })).sort((a, b) => b.score - a.score);
  return sorted.map((entry) => ({ ...entry, rank: 1 + sorted.findIndex((other) => other.score === entry.score) }));
}
