/**
 * The forehead round (PRD 3.6): round 1 with one card each. A bot sees the three cards of the others but
 * not its own, so it knows exactly which cards its own can be, and can work out the chance that it takes
 * the one trick. No sampling is needed: the few possible cards are all tried.
 */
/** @import { BotView, CardId, Profile, Suit } from "../types" */
/** @import { createRng } from "../rng.js" */
import { CARDS } from "../cards.js";
import { SUITS, PLAYERS } from "../config.js";
import { allowedBids, trickWinner } from "../rules.js";

/** True if the bot has to decide without seeing its own card. @param {BotView} view */
export const ownCardHidden = (view) => (view.seen ?? []).some((cards) => cards !== null) && view.hand.length === 0;

/** The cards that the own card can be. @param {BotView} view */
function possibleCards(view) {
  const known = new Set([...view.seen.flatMap((cards) => cards ?? []), ...(view.trumpCard === null ? [] : [view.trumpCard])]);
  return CARDS.map((card) => card.id).filter((id) => !known.has(id));
}

/**
 * Chance (0–1) that the own card takes the trick, for a trump suit.
 * @param {BotView} view
 * @param {Suit | null} trump
 */
export function winChance(view, trump) {
  const options = possibleCards(view);
  let wins = 0;
  for (const own of options) {
    const trick = Array.from({ length: PLAYERS }, (_, i) => {
      const player = (view.leader + i) % PLAYERS;
      return { player, card: player === view.player ? own : /** @type {CardId[]} */ (view.seen[player])[0] };
    });
    if (trickWinner(trick, trump) === view.player) wins++;
  }
  return wins / options.length;
}

/** Bidding 1 pays more than bidding 0 once the chance is above 3/7 (+30 or −10 against +20 or −10). */
const THRESHOLD = 3 / 7;

/**
 * @param {BotView} view
 * @param {Profile} profile
 * @param {ReturnType<typeof createRng>} rng
 * @returns {number} 0 or 1
 */
export function headbandBid(view, profile, rng) {
  const noise = (rng.next() * 2 - 1) * profile.bid.noise * 0.2;
  const estimate = winChance(view, view.trump) + profile.bid.bias * 0.15 + noise;
  const wanted = estimate > THRESHOLD ? 1 : 0;
  const allowed = allowedBids(view.round, view.bids, view.settings);
  return allowed.includes(wanted) ? wanted : allowed[0];
}

/** The suit that gives the dealer's unseen card the best chance. @param {BotView} view @returns {Suit} */
export function headbandTrump(view) {
  return SUITS.map((suit) => ({ suit, chance: winChance(view, suit) }))
    .reduce((best, entry) => (entry.chance > best.chance ? entry : best)).suit;
}
