/** Following suit, trick winner and allowed bids (PRD 3.4, 3.5). */
/** @import { CardId, GameSettings, Play, PlayerId, Suit } from "./types" */
import { isJester, isWizard, rankOf, suitOf } from "./cards.js";
import { PLAYERS } from "./config.js";

/**
 * True while the own card is hidden in the forehead round (PRD 3.6): round 1, setting on, until all have bid.
 * @param {{ settings: Pick<GameSettings, "headband">, round: number, phase: string }} state
 */
export const headbandBidding = (state) =>
  state.settings.headband === true && state.round === 1 && ["DEAL", "CHOOSE_TRUMP", "BID"].includes(state.phase);

/**
 * The suit that has to be followed, or null while the trick is free.
 * @param {readonly Play[]} trick cards in the order played
 * @param {Pick<GameSettings, "wizardLead">} settings
 * @returns {Suit | null}
 */
export function leadSuit(trick, settings) {
  // The first card that is not a jester decides whether the wizard rule applies.
  const first = trick.find((play) => !isJester(play.card));
  if (first && isWizard(first.card) && settings.wizardLead === "free") return null;
  for (const play of trick) {
    const suit = suitOf(play.card);
    if (suit) return suit;
  }
  return null;
}

/**
 * @param {readonly CardId[]} hand
 * @param {readonly Play[]} trick
 * @param {Pick<GameSettings, "wizardLead">} settings
 * @returns {CardId[]}
 */
export function legalFromHand(hand, trick, settings) {
  const suit = leadSuit(trick, settings);
  if (!suit || !hand.some((card) => suitOf(card) === suit)) return [...hand];
  return hand.filter((card) => suitOf(card) === suit || suitOf(card) === null);
}

/**
 * @param {{ hands: readonly (readonly CardId[])[], trick: readonly Play[] }} state
 * @param {PlayerId} player
 * @param {Pick<GameSettings, "wizardLead">} settings
 * @returns {CardId[]}
 */
export function legalCards(state, player, settings) {
  return legalFromHand(state.hands[player], state.trick, settings);
}

/**
 * @param {readonly Play[]} trick a complete trick
 * @param {Suit | null} trump
 * @returns {PlayerId}
 */
export function trickWinner(trick, trump) {
  const wizard = trick.find((play) => isWizard(play.card));
  if (wizard) return wizard.player;

  const suited = trick.filter((play) => suitOf(play.card) !== null);
  if (suited.length === 0) return trick[0].player; // only jesters: the first one

  const trumps = suited.filter((play) => suitOf(play.card) === trump);
  const candidates = trumps.length ? trumps : suited.filter((play) => suitOf(play.card) === suitOf(suited[0].card));
  return candidates.reduce((best, play) => (rankOf(play.card) > rankOf(best.card) ? play : best)).player;
}

/**
 * The values a player may bid now.
 * @param {number} round number of tricks in this round
 * @param {readonly (number | null)[]} bids one entry per player, null while not bid
 * @param {Pick<GameSettings, "dealerRule">} settings
 * @returns {number[]}
 */
export function allowedBids(round, bids, settings) {
  const all = Array.from({ length: round + 1 }, (_, value) => value);
  const made = bids.filter((bid) => bid !== null);
  if (!settings.dealerRule || made.length !== PLAYERS - 1) return all;
  // The last bidder must not make the sum equal to the number of tricks.
  const forbidden = round - made.reduce((sum, bid) => sum + bid, 0);
  return all.filter((value) => value !== forbidden);
}
