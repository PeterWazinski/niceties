/** A quick estimate of how many stings a card will cost (PRD 4.4). */
/** @import { BotView, Card } from "../types" */
import { sumStings } from "../cards.js";
import { ROW_SIZE } from "../config.js";
import { cheapestRow, endOf, targetRow } from "../rules.js";

/** Share of the cards between two numbers that opponents are expected to put there in this turn. */
const CROWD = 0.33;

/** @param {readonly (readonly Card[])[]} rows @param {Card} card */
export function risk(rows, card) {
  const target = targetRow(rows, card);
  if (target < 0) return sumStings(rows[cheapestRow(rows)]) + 0.5;
  const row = rows[target];
  const free = ROW_SIZE - row.length;
  if (free === 0) return sumStings(row) + 1;
  // Cards of others that fit between the end of the row and this card would fill the row first.
  const gap = card - endOf(row) - 1;
  const chance = Math.max(0, Math.min(1, (gap * CROWD - free + 1) / 3));
  return sumStings(row) * chance + gap * 0.02;
}

/** The card with the lowest risk. @param {BotView} view @returns {Card} */
export const safestCard = ({ rows, hand }) =>
  hand.reduce((best, card) => (risk(rows, card) < risk(rows, best) ? card : best));
