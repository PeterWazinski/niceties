/** Domain types of Augur, imported in JSDoc with `@import`. */

export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

export interface Card {
  /** 0–59, unique for every card, including each wizard and jester (PRD 3.2). */
  id: number;
  kind: "suit" | "wizard" | "jester";
  /** For wizards and jesters the suit is decoration only. */
  suit: Suit;
  /** 2–14 (jack 11, queen 12, king 13, ace 14) for suit cards, otherwise 0. */
  rank: number;
}

export type RoundCount = 3 | 10 | 15;

/** Settings of PRD 3.8; further entries are added with the phases that need them. */
export interface Settings {
  rounds: RoundCount;
}
