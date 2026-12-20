/** The 60 cards. Everywhere else a card is its id. */
/** @import { Card, CardId, Suit } from "./types" */
import { SUITS } from "./config.js";

const FIRST_WIZARD = 52;
const FIRST_JESTER = 56;

/** @type {readonly Card[]} */
export const CARDS = Object.freeze(Array.from({ length: 60 }, (_, id) => {
  if (id < FIRST_WIZARD) {
    return Object.freeze({ id, kind: "suit", suit: SUITS[Math.floor(id / 13)], rank: (id % 13) + 2 });
  }
  const kind = id < FIRST_JESTER ? "wizard" : "jester";
  return Object.freeze({ id, kind, suit: SUITS[id % 4], rank: 0 });
}));

/** @param {CardId} id */
export const isWizard = (id) => CARDS[id].kind === "wizard";
/** @param {CardId} id */
export const isJester = (id) => CARDS[id].kind === "jester";

/** The suit that counts in play; null for wizards and jesters. @param {CardId} id @returns {Suit | null} */
export const suitOf = (id) => (CARDS[id].kind === "suit" ? CARDS[id].suit : null);
/** @param {CardId} id */
export const rankOf = (id) => CARDS[id].rank;

/** @param {Suit} suit @param {number} rank 2–14 @returns {CardId} */
export const cardId = (suit, rank) => SUITS.indexOf(suit) * 13 + rank - 2;
