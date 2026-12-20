/** The one interface to a bot: trump, bid and card from a view of the game. */
/** @import { BotView, CardId, Decision, GameState, PlayerId, Profile, Suit } from "../types" */
import { createRng } from "../rng.js";
import { legalFromHand } from "../rules.js";
import { chooseTrumpByCount, heuristicBid, heuristicCard } from "./heuristics.js";
import { simulateBid } from "./search/bidding.js";
import { pimc } from "./search/pimc.js";
import { endgame } from "./search/endgame.js";
import { headbandBid, headbandTrump, ownCardHidden } from "./headband.js";
import { ismcts } from "./search/ismcts.js";

/** The search variants of PRD 4.6, chosen by `play.algorithm`. B differs from A by its profile. */
const ALGORITHMS = { A: variantA, B: pimc, C: endgame, D: ismcts };

/** The port of the Python bot: no inference. @type {typeof pimc} */
function variantA(view, profile, rng) {
  return pimc(view, { ...profile, play: { ...profile.play, inference: "none" } }, rng);
}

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
  if (ownCardHidden(view)) return headbandTrump(view);
  return chooseTrumpByCount(view.hand);
}

/** @param {BotView} view @param {Profile} profile @param {number} seed @returns {number} */
export function decideBid(view, profile, seed) {
  const rng = createRng(seed);
  if (ownCardHidden(view)) return headbandBid(view, profile, rng);
  return profile.bid.method === "simulate" ? simulateBid(view, profile, rng) : heuristicBid(view, profile, rng);
}

/** @param {BotView} view @param {Profile} profile @param {number} seed @returns {CardId} */
export function decideCard(view, profile, seed) {
  const rng = createRng(seed);
  const legal = legalFromHand(view.hand, view.trick, view.settings);
  if (legal.length === 1) return legal[0];
  if (rng.next() < profile.play.mistakeRate) return legal[rng.int(legal.length)];
  if (profile.play.method !== "montecarlo" || profile.play.rollouts === 0) return heuristicCard(view, profile);
  return chooseCard(view, profile, rng);
}

/** @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng @returns {CardId} */
export function chooseCard(view, profile, rng) {
  return ALGORITHMS[profile.play.algorithm](view, profile, rng);
}

/**
 * @param {Decision} decision
 * @param {BotView} view
 * @param {Profile} profile
 * @param {number} seed
 * @returns {Suit | number} trump suit, bid or card
 */
export function decide(decision, view, profile, seed) {
  if (decision === "trump") return decideTrump(view, profile);
  return decision === "bid" ? decideBid(view, profile, seed) : decideCard(view, profile, seed);
}
