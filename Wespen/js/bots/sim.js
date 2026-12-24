/** Plays a round to its end very fast: rows as plain numbers, no copies of the state. Rules as in state.js. */
/** @import { Card } from "../types" */
import { CARD_COUNT, stingsOf, sumStings } from "../cards.js";
import { ROW_SIZE } from "../config.js";
import { endOf } from "../rules.js";

/** Stings by card. */
const STINGS = Uint8Array.from({ length: CARD_COUNT + 1 }, (_, card) => (card ? stingsOf(card) : 0));
/** Share of the cards between two numbers that opponents are expected to put there in this turn. */
const CROWD = 0.33;

/** Last card, number of cards and stings of every row. @typedef {{ end: number[], size: number[], stings: number[] }} Table */

/** @param {readonly (readonly Card[])[]} rows @returns {Table} */
export const tableOf = (rows) => ({ end: rows.map(endOf), size: rows.map((row) => row.length), stings: rows.map(sumStings) });

/** @param {Table} table @returns {Table} */
export const copyTable = ({ end, size, stings }) => ({ end: end.slice(), size: size.slice(), stings: stings.slice() });

/** @param {Table} table */
function cheapest({ stings }) {
  let best = 0;
  for (let row = 1; row < stings.length; row++) if (stings[row] < stings[best]) best = row;
  return best;
}

/** @param {Table} table @param {Card} card the row for the card, or -1 */
function target({ end }, card) {
  let best = -1;
  for (let row = 0; row < end.length; row++) if (end[row] < card && (best < 0 || end[row] > end[best])) best = row;
  return best;
}

/** Places a card and returns the stings it costs. A card that is too low takes the cheapest row. @param {Table} table @param {Card} card */
export function put(table, card) {
  let row = target(table, card);
  let cost = 0;
  if (row < 0 || table.size[row] >= ROW_SIZE) {
    if (row < 0) row = cheapest(table);
    cost = table.stings[row];
    table.size[row] = 0;
    table.stings[row] = 0;
  }
  table.end[row] = card;
  table.size[row]++;
  table.stings[row] += STINGS[card];
  return cost;
}

/** An estimate of the stings a card will cost (PRD 4.4). @param {Table} table @param {Card} card */
export function risk(table, card) {
  const row = target(table, card);
  if (row < 0) return table.stings[cheapest(table)] + 0.5;
  const free = ROW_SIZE - table.size[row];
  if (free <= 0) return table.stings[row] + 1;
  // Cards of others that fit between the end of the row and this card would fill the row first.
  const gap = card - table.end[row] - 1;
  const chance = Math.max(0, Math.min(1, (gap * CROWD - free + 1) / 3));
  return table.stings[row] * chance + gap * 0.02;
}

/** Index of the card with the lowest risk. @param {Table} table @param {readonly Card[]} hand */
export function safest(table, hand) {
  let best = 0;
  let lowest = Infinity;
  for (let i = 0; i < hand.length; i++) {
    const value = risk(table, hand[i]);
    if (value < lowest) [best, lowest] = [i, value];
  }
  return best;
}

/**
 * One turn: the cards are placed in ascending order.
 * @param {Table} table changed @param {readonly Card[]} cards one per player @param {number[]} costs stings per player, added to
 */
export function playTurn(table, cards, costs) {
  const order = cards.map((_, player) => player).sort((a, b) => cards[a] - cards[b]);
  for (const player of order) costs[player] += put(table, cards[player]);
}
