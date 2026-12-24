/** The one interface to the bots: a card or a row from a view of the game. */
/** @import { BotView, Card, GameState, PlayerId } from "../types" */
import { createRng } from "../rng.js";
import { cheapestRow } from "../rules.js";
import { safestCard } from "./heuristics.js";

/** Now and then a bot plays any card, so that it cannot be predicted. */
const SURPRISE = 0.1;

/**
 * A seed for one decision, derived from the game seed and the position. A reloaded game therefore
 * decides the same, and thinking bots do not change the cards that are dealt later.
 * @param {GameState} state @param {PlayerId} player
 */
export const botSeed = (state, player) =>
  [state.seed, state.round, state.turn, player].reduce((hash, part) => Math.imul(hash ^ part, 0x01000193) >>> 0, 0x811c9dc5);

/** @param {BotView} view @param {number} seed @returns {Card} */
export function decideCard(view, seed) {
  const rng = createRng(seed);
  return rng.next() < SURPRISE ? view.hand[rng.int(view.hand.length)] : safestCard(view);
}

/** @param {BotView} view */
export const decideRow = (view) => cheapestRow(view.rows);
