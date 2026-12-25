// Shared types, imported in JSDoc with `@import`.
export type Language = "de" | "en";

/** The number on the card, 1–104. */
export type Card = number;
/** 0 is the human. */
export type PlayerId = number;

export type Level = "easy" | "medium" | "hard";
export type Speed = "slow" | "normal" | "fast";

export interface Settings {
  /** Shows the stings of every row beside it. */
  counter: boolean;
  /** Counts for the next game. */
  level: Level;
  speed: Speed;
  /** null = language of the device */
  language: Language | null;
}

export interface Rng {
  next(): number;
  int(n: number): number;
  shuffle<T>(array: T[]): T[];
  getState(): number;
}

export type Phase = "DEAL" | "CHOOSE" | "PLACE" | "CHOOSE_ROW" | "ROUND_DONE" | "GAME_OVER";

/** A card that was played and is not placed yet. */
export interface Played {
  player: PlayerId;
  card: Card;
}

/** One placed card. add: put at the end; full: took a row of five; low: fitted nowhere, took a chosen row. */
export interface PlaceEvent extends Played {
  row: number;
  kind: "add" | "full" | "low";
  taken: Card[];
  stings: number;
}

/** Names in the code: turn = "Runde" (everybody plays one card), round = "Durchgang" (ten turns). */
export interface GameState {
  version: 1;
  seed: number;
  level: Level;
  rng: number;
  phase: Phase;
  round: number;
  /** 1–10 */
  turn: number;
  hands: Card[][];
  rows: Card[][];
  /** Chosen cards that still lie face down. */
  chosen: (Card | null)[];
  /** Revealed cards that are not placed yet, ascending. */
  queue: Played[];
  /** All cards of the current turn, ascending; stays until the next turn is complete. */
  played: Played[];
  /** Cards taken in this round. */
  nests: Card[][];
  /** Stings per round and player. */
  history: number[][];
  totals: number[];
  event: PlaceEvent | null;
}

/** Times of all steps in ms (PRD 5.3). */
export interface Pace {
  flip: number;
  reveal: number;
  think: number;
  mark: number;
  fly: number;
  alarm: number;
  collect: number;
  settle: number;
  rest: number;
}
/** One step of the animation of a placed card. */
export interface Step {
  type: "mark" | "fly" | "alarm" | "collect" | "settle" | "rest";
  ms: number;
}

export type Action =
  | { type: "next" }
  | { type: "choose"; player: PlayerId; card: Card }
  | { type: "chooseRow"; player: PlayerId; row: number };

/** What a player may know (PRD 4.2). */
export interface BotView {
  player: PlayerId;
  turn: number;
  hand: Card[];
  handSizes: number[];
  rows: Card[][];
  /** Revealed cards that are not placed yet. */
  queue: Played[];
  nests: Card[][];
  totals: number[];
}

/** The rules as shown in the help; `**bold**` is the only markup in texts. */
export type RulesBlock =
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "cards"; cards: Card[] }
  /** `row`: the row chosen for a card that is too low, or null */
  | { type: "example"; before: Card[][]; played: Card[]; row: number | null; after: Card[][] };
export interface RulesSection {
  title: string;
  blocks: RulesBlock[];
}
