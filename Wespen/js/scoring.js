/** Scores, the end of the game and the ranking (PRD 3.6). Fewer stings are better. */
import { TARGET } from "./config.js";

/** The game ends when somebody has reached the target after a round. @param {readonly number[]} totals */
export const isOver = (totals) => totals.some((total) => total >= TARGET);

/**
 * Places in the ranking; equal stings share a place.
 * @param {readonly number[]} totals
 * @returns {{ player: number, total: number, place: number }[]} best first
 */
export function ranking(totals) {
  return totals
    .map((total, player) => ({ player, total, place: 1 + totals.filter((other) => other < total).length }))
    .sort((a, b) => a.total - b.total || a.player - b.player);
}
