/** The one interface to the bots: a card or a row from a view of the game. */
/** @import { BotView, Card, GameState, PlayerId } from "../types" */
import { createRng } from "../rng.js";
import { cheapestRow } from "../rules.js";
import { searchCard } from "./pimc.js";
import { safest, tableOf } from "./sim.js";

/**
 * A seed for one decision, derived from the game seed and the position. A reloaded game therefore
 * decides the same, and thinking bots do not change the cards that are dealt later.
 * @param {GameState} state @param {PlayerId} player
 */
export const botSeed = (state, player) =>
  [state.seed, state.round, state.turn, player].reduce((hash, part) => Math.imul(hash ^ part, 0x01000193) >>> 0, 0x811c9dc5);

/**
 * @param {BotView} view @param {number} simulations the difficulty; 0 = the quick estimate alone (test player, PRD 4.5)
 * @param {number} seed @returns {Card}
 */
export const decideCard = (view, simulations, seed) => (simulations > 0
  ? searchCard(view, simulations, createRng(seed))
  : view.hand[safest(tableOf(view.rows), view.hand)]);

/** @param {BotView} view */
export const decideRow = (view) => cheapestRow(view.rows);
