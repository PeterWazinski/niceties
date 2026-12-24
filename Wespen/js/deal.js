/** Dealing a round (PRD 3.3). */
/** @import { Card, Rng } from "./types" */
import { CARDS } from "./cards.js";
import { HAND_SIZE, ROWS } from "./config.js";

/**
 * Hands in ascending order and the first card of each row; the rest of the deck stays unknown.
 * @param {Rng} rng @param {number} players
 * @returns {{ hands: Card[][], rows: Card[][] }}
 */
export function deal(rng, players) {
  const deck = rng.shuffle([...CARDS]);
  const hands = Array.from({ length: players }, () => deck.splice(0, HAND_SIZE).sort((a, b) => a - b));
  const rows = Array.from({ length: ROWS }, () => deck.splice(0, 1));
  return { hands, rows };
}
