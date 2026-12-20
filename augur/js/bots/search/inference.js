/** How likely a sampled world is, given what the others bid (PRD 4.2, play.inference). */
/** @import { BotView, CardId } from "../../types" */
import { handStrength } from "../heuristics.js";
import { playedCards } from "./determinize.js";

/** Standard deviation of a bid around the strength of the hand, in tricks. */
const SPREAD = 1;

/**
 * Returns a weight function for worlds of this view.
 * @param {BotView} view
 * @returns {(hands: CardId[][]) => number}
 */
export function bidWeight(view) {
  const played = playedCards(view);
  return (hands) => {
    let weight = 1;
    for (let player = 0; player < 4; player++) {
      const bid = view.bids[player];
      if (player === view.player || bid === null) continue;
      // The bid was made with the whole hand, including the cards played since.
      const miss = handStrength([...hands[player], ...played[player]], view.trump) - bid;
      weight *= Math.exp(-(miss * miss) / (2 * SPREAD * SPREAD));
    }
    // Never zero, so that unlikely worlds still count a little.
    return Math.max(weight, 1e-6);
  };
}
