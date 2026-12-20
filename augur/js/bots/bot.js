/** The one interface to a bot: trump, bid and card from a view of the game. */
/** @import { BotView, CardId, Decision, GameState, PlayerId, Profile, Suit } from "../types" */
import { createRng } from "../rng.js";
import { legalFromHand } from "../rules.js";
import { chooseTrumpByCount, heuristicBid, heuristicCard } from "./heuristics.js";

/**
 * A seed for one decision, derived from the game seed and the position. A reloaded game therefore
 * decides the same, and thinking bots do not change the cards that are dealt later.
 * @param {GameState} state
 * @param {PlayerId} player
 * @param {Decision} decision
 */
export function botSeed(state, player, decision) {
  const parts = [state.seed, state.round, state.tricks.length, state.trick.length, player, decision.length];
  return parts.reduce((hash, part) => Math.imul(hash ^ part, 0x01000193) >>> 0, 0x811c9dc5);
}

/** @param {BotView} view @param {Profile} profile @returns {Suit} */
export function decideTrump(view, profile) {
  return chooseTrumpByCount(view.hand);
}

/** @param {BotView} view @param {Profile} profile @param {number} seed @returns {number} */
export function decideBid(view, profile, seed) {
  return heuristicBid(view, profile, createRng(seed));
}

/** @param {BotView} view @param {Profile} profile @param {number} seed @returns {CardId} */
export function decideCard(view, profile, seed) {
  const rng = createRng(seed);
  const legal = legalFromHand(view.hand, view.trick, view.settings);
  if (legal.length === 1) return legal[0];
  if (rng.next() < profile.play.mistakeRate) return legal[rng.int(legal.length)];
  return heuristicCard(view, profile);
}
