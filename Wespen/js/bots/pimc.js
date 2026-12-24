/**
 * Monte Carlo search (PRD 4.4): deal the unknown cards at random, try an own card, play the round to its end with
 * the quick estimate for everybody, and prefer the cards that did well (UCB).
 */
/** @import { BotView, Card, Rng } from "../types" */
import { CARDS } from "../cards.js";
import { copyTable, playTurn, safest, tableOf } from "./sim.js";

/** How curious the search is about cards that were tried seldom; in stings. */
const EXPLORATION = 4;
/** Share of random cards in the simulated play, so that nobody is predictable. */
const SURPRISE = 0.15;
/** A guard for very slow devices; the budget counts simulations, not time. */
const TIME_LIMIT = 2000;

/** Cards that the player has not seen in this round: with the others or aside. @param {BotView} view @returns {Card[]} */
export function unseenCards(view) {
  const seen = new Set([view.hand, ...view.rows, ...view.nests, view.queue.map((play) => play.card)].flat());
  return CARDS.filter((card) => !seen.has(card));
}

/** Possible hands of the other players. @param {BotView} view @param {Card[]} unseen shuffled in part @param {Rng} rng @returns {Card[][]} */
export function dealUnseen(view, unseen, rng) {
  let used = 0;
  return view.handSizes.map((size, player) => {
    if (player === view.player) return view.hand.slice();
    const hand = [];
    for (let i = 0; i < size; i++, used++) {
      const pick = used + rng.int(unseen.length - used);
      [unseen[used], unseen[pick]] = [unseen[pick], unseen[used]];
      hand.push(unseen[used]);
    }
    return hand;
  });
}

/** @param {BotView} view @param {number} simulations @param {Rng} rng @returns {Card} */
export function searchCard(view, simulations, rng) {
  const { hand, player } = view;
  if (hand.length === 1) return hand[0];
  const start = tableOf(view.rows);
  const unseen = unseenCards(view);
  const tries = hand.map(() => 0);
  const sums = hand.map(() => 0);
  const others = view.handSizes.length - 1;
  const deadline = Date.now() + TIME_LIMIT;

  for (let n = 0; n < simulations; n++) {
    if ((n & 63) === 63 && Date.now() > deadline) break;
    let arm = 0;
    let best = -Infinity;
    for (let i = 0; i < hand.length; i++) {
      // Among cards that were never tried any order is as good as another.
      const score = tries[i] ? sums[i] / tries[i] + EXPLORATION * Math.sqrt(Math.log(n) / tries[i]) : 1e6 + rng.next();
      if (score > best) [arm, best] = [i, score];
    }
    const hands = dealUnseen(view, unseen, rng);
    const table = copyTable(start);
    const costs = hands.map(() => 0);
    for (let first = true; hands[player].length; first = false) {
      const cards = hands.map((cardsLeft, who) => {
        const i = first && who === player ? arm : rng.next() < SURPRISE ? rng.int(cardsLeft.length) : safest(table, cardsLeft);
        return cardsLeft.splice(i, 1)[0];
      });
      playTurn(table, cards, costs);
    }
    // Own stings compared with the average of the others.
    const total = costs.reduce((sum, cost) => sum + cost, 0);
    sums[arm] += (total - costs[player]) / others - costs[player];
    tries[arm]++;
  }

  let choice = 0;
  for (let i = 1; i < hand.length; i++) {
    if (tries[i] > tries[choice] || (tries[i] === tries[choice] && sums[i] / (tries[i] || 1) > sums[choice] / (tries[choice] || 1))) choice = i;
  }
  return hand[choice];
}
