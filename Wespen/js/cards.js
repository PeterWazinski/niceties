/** The 104 cards. A card is its number; the number decides how many wasps (= stings) it carries (PRD 3.2). */
/** @import { Card } from "./types" */

export const CARD_COUNT = 104;

/** @type {readonly Card[]} */
export const CARDS = Object.freeze(Array.from({ length: CARD_COUNT }, (_, i) => i + 1));

/** Wasps on a card. @param {Card} card */
export function stingsOf(card) {
  if (card === 55) return 7;
  if (card % 11 === 0) return 5;
  if (card % 10 === 0) return 3;
  return card % 5 === 0 ? 2 : 1;
}

/** Wasps on several cards. @param {readonly Card[]} cards */
export const sumStings = (cards) => cards.reduce((sum, card) => sum + stingsOf(card), 0);
