/** Bidding, playing and trump choice without search; ports of the Python heuristics (PRD 4.2, 4.4). */
/** @import { BotView, CardId, Profile, Style, Suit } from "../types" */
/** @import { createRng } from "../rng.js" */
import { isJester, isWizard, rankOf, suitOf } from "../cards.js";
import { allowedBids, legalFromHand } from "../rules.js";
import { SUITS } from "../config.js";

/** How the styles differ in play. @type {Record<Style, { trumpConservation: number, hide: boolean }>} */
const STYLE_PLAY = {
  cautious: { trumpConservation: 0.8, hide: true },
  balanced: { trumpConservation: 0.5, hide: false },
  aggressive: { trumpConservation: 0.3, hide: false },
};

/** @type {Record<number, number>} */
const RANK_VALUE = { 14: 0.85, 13: 0.65, 12: 0.45, 11: 0.3, 10: 0.15, 9: 0.15 };

/** Expected number of tricks of a hand. @param {readonly CardId[]} hand @param {Suit | null} trump */
export function handStrength(hand, trump) {
  let strength = 0;
  for (const card of hand) {
    if (isWizard(card)) strength += 1;
    else if (!isJester(card)) {
      const value = RANK_VALUE[rankOf(card)] ?? 0.05;
      strength += suitOf(card) === trump ? value * 1.5 : value;
    }
  }
  return strength;
}

/**
 * @param {BotView} view
 * @param {Profile} profile
 * @param {ReturnType<typeof createRng>} rng
 */
export function heuristicBid(view, profile, rng) {
  const position = view.bids.filter((bid) => bid !== null).length;
  const noise = (rng.next() * 2 - 1) * profile.bid.noise;
  // Later bidders are a little more careful, as in the Python app.
  const estimate = handStrength(view.hand, view.trump) * (1 - position * 0.05) + profile.bid.bias + noise;
  return nearest(allowedBids(view.round, view.bids, view.settings), estimate);
}

/** @param {number[]} values @param {number} target */
const nearest = (values, target) =>
  values.reduce((best, value) => (Math.abs(value - target) < Math.abs(best - target) ? value : best));

/**
 * @param {BotView} view
 * @param {Profile} profile
 * @returns {CardId}
 */
export function heuristicCard(view, profile) {
  const legal = legalFromHand(view.hand, view.trick, view.settings);
  if (legal.length === 1) return legal[0];
  const needed = (view.bids[view.player] ?? 0) - view.tricksWon[view.player];
  return needed > 0 ? playToWin(view, legal, profile) : playToLose(view.trump, legal, profile);
}

/** @param {CardId[]} cards */
const byRank = (cards) => [...cards].sort((a, b) => rankOf(a) - rankOf(b));

/** @param {BotView} view @param {CardId[]} legal @param {Profile} profile */
function playToWin(view, legal, profile) {
  const { trumpConservation } = STYLE_PLAY[profile.play.style];
  const wizard = legal.find(isWizard);
  // Careful players keep a wizard for later while they still hold many cards.
  if (wizard !== undefined && (trumpConservation < 0.7 || view.hand.length <= 3)) return wizard;

  const trumps = byRank(legal.filter((card) => view.trump !== null && suitOf(card) === view.trump));
  if (trumps.length) return trumpConservation > 0.6 ? trumps[0] : trumps[trumps.length - 1];

  const suited = byRank(legal.filter((card) => suitOf(card) !== null));
  return suited.at(-1) ?? wizard ?? legal[0];
}

/** @param {Suit | null} trump @param {CardId[]} legal @param {Profile} profile */
function playToLose(trump, legal, profile) {
  const jester = legal.find(isJester);
  if (jester !== undefined) return jester;
  const suited = byRank(legal.filter((card) => suitOf(card) !== null));
  // Hiding information: not the very lowest card.
  if (STYLE_PLAY[profile.play.style].hide && legal.length > 2 && suited.length >= 2) return suited[1];
  return suited.find((card) => suitOf(card) !== trump) ?? suited[0] ?? legal[0];
}

/** Most cards, then the higher sum of ranks, then the fixed order of the suits. @param {readonly CardId[]} hand */
export function chooseTrumpByCount(hand) {
  const rated = SUITS.map((suit) => {
    const cards = hand.filter((card) => suitOf(card) === suit);
    return { suit, count: cards.length, sum: cards.reduce((sum, card) => sum + rankOf(card), 0) };
  });
  rated.sort((a, b) => b.count - a.count || b.sum - a.sum);
  return rated[0].suit;
}
