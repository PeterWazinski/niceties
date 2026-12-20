/** A fast policy that keeps everybody's bid in mind, to play a world to the end of the round. */
/** @import { CardId } from "../../types" */
/** @import { Sim } from "./sim.js" */
import { JESTER, legalMoves, playCard, RANK, SUIT, toMove, winningIndex, WIZARD } from "./sim.js";

/** How strong a card is in general. @param {CardId} card @param {number} trump */
const strength = (card, trump) =>
  WIZARD[card] ? 100 : JESTER[card] ? 0 : RANK[card] + (SUIT[card] === trump ? 13 : 0);

/** @param {Sim} sim @returns {CardId} */
export function rolloutCard(sim) {
  const legal = legalMoves(sim);
  if (legal.length === 1) return legal[0];
  const player = toMove(sim);
  const wants = sim.bids[player] > sim.won[player];
  const { trick, trump } = sim;
  const position = trick.length;

  // Strongest and weakest among the cards that would take the trick now, and among the others.
  let winHigh = -1, winLow = -1, loseHigh = -1, loseLow = -1;
  for (const card of legal) {
    trick.push(card);
    const wins = winningIndex(trick, trump) === position;
    trick.pop();
    const value = strength(card, trump);
    if (wins) {
      if (winHigh < 0 || value > strength(winHigh, trump)) winHigh = card;
      if (winLow < 0 || value < strength(winLow, trump)) winLow = card;
    } else {
      if (loseHigh < 0 || value > strength(loseHigh, trump)) loseHigh = card;
      if (loseLow < 0 || value < strength(loseLow, trump)) loseLow = card;
    }
  }

  const last = position === 3;
  if (wants) {
    if (winHigh >= 0) {
      if (position === 0) return winHigh;
      return last ? winLow : winHigh;
    }
    return loseLow;
  }
  if (position === 0) return winLow >= 0 && loseLow >= 0 ? lower(winLow, loseLow, trump) : winLow >= 0 ? winLow : loseLow;
  if (loseHigh >= 0) return loseHigh;
  return last ? winHigh : winLow;
}

/** @param {CardId} a @param {CardId} b @param {number} trump */
const lower = (a, b, trump) => (strength(a, trump) <= strength(b, trump) ? a : b);

/** Plays the round to its end. Changes `sim`. @param {Sim} sim */
export function rollout(sim) {
  while (sim.left > 0) playCard(sim, rolloutCard(sim));
  return sim;
}
