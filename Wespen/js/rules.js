/** Where a card goes (PRD 3.5). Pure functions on the rows. */
/** @import { Card } from "./types" */
import { sumStings } from "./cards.js";
import { ROW_SIZE } from "./config.js";

/** The last card of a row. @param {readonly Card[]} row */
export const endOf = (row) => row[row.length - 1];

/**
 * The row with the highest last card below the card, or -1 if the card is lower than all of them.
 * @param {readonly (readonly Card[])[]} rows @param {Card} card
 */
export function targetRow(rows, card) {
  let best = -1;
  rows.forEach((row, i) => {
    if (endOf(row) < card && (best < 0 || endOf(row) > endOf(rows[best]))) best = i;
  });
  return best;
}

/** @param {readonly Card[]} row */
export const isFull = (row) => row.length >= ROW_SIZE;

/** The row with the fewest stings, the topmost of equals. @param {readonly (readonly Card[])[]} rows */
export function cheapestRow(rows) {
  const sums = rows.map(sumStings);
  return sums.indexOf(Math.min(...sums));
}
