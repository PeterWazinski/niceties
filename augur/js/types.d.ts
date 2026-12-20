/** Domain types of Augur, imported in JSDoc with `@import`. */

export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

/** 0–59, unique for every card, including each wizard and jester (PRD 3.2). */
export type CardId = number;

/** 0 is the human; 1, 2, 3 follow clockwise (left, top, right). */
export type PlayerId = number;

export interface Card {
  id: CardId;
  kind: "suit" | "wizard" | "jester";
  /** For wizards and jesters the suit is decoration only. */
  suit: Suit;
  /** 2–14 (jack 11, queen 12, king 13, ace 14) for suit cards, otherwise 0. */
  rank: number;
}

export interface Play {
  player: PlayerId;
  card: CardId;
}

export type RoundCount = 3 | 10 | 15;
export type BotLevel = "beginner" | "intermediate" | "expert";
/** PRD 3.5: after a led wizard the next suit card sets the suit, or everything is free. */
export type WizardLead = "nextSuit" | "free";
export type BotSpeed = "slow" | "normal" | "fast";
export type Theme = "navy" | "darkgreen";
export type Language = "de" | "en";

/** The settings that are frozen when a game starts (PRD 3.8). */
export interface GameSettings {
  rounds: RoundCount;
  level: BotLevel;
  dealerRule: boolean;
  wizardLead: WizardLead;
  /** PRD 3.6: in round 1 everybody sees the cards of the others but not their own until all have bid. */
  headband: boolean;
}

/** All settings of PRD 3.8. */
export interface Settings extends GameSettings {
  speed: BotSpeed;
  theme: Theme;
  /** null: follow the device language. */
  language: Language | null;
}

export type Phase = "DEAL" | "CHOOSE_TRUMP" | "BID" | "PLAY" | "TRICK_DONE" | "ROUND_DONE" | "GAME_OVER";

export type Action =
  | { type: "chooseTrump"; player: PlayerId; suit: Suit }
  | { type: "bid"; player: PlayerId; value: number }
  | { type: "play"; player: PlayerId; card: CardId }
  /** Deals, clears a finished trick or moves on after a round. */
  | { type: "next" };

export interface RoundResult {
  round: number;
  bids: number[];
  won: number[];
  points: number[];
}

/** Everything about a running game; plain data, so it can be stored as JSON. */
export interface GameState {
  version: 1;
  seed: number;
  /** Position of the random generator. */
  rng: number;
  settings: GameSettings;
  phase: Phase;
  /** 1-based. */
  round: number;
  dealer: PlayerId;
  hands: CardId[][];
  trumpCard: CardId | null;
  trump: Suit | null;
  /** One entry per player, null while not bid. */
  bids: (number | null)[];
  /** Who leads the current trick. */
  leader: PlayerId;
  trick: Play[];
  tricksWon: number[];
  /** Finished tricks of the current round. */
  tricks: { plays: Play[]; winner: PlayerId }[];
  history: RoundResult[];
  totals: number[];
}

/** What one player knows; bots get nothing else, so they cannot cheat. */
export interface BotView {
  player: PlayerId;
  settings: GameSettings;
  round: number;
  dealer: PlayerId;
  /** Empty while the own card is still hidden (forehead round). */
  hand: CardId[];
  /** The hands this player can see: the others in the forehead round, otherwise null. */
  seen: (CardId[] | null)[];
  handSizes: number[];
  trumpCard: CardId | null;
  trump: Suit | null;
  bids: (number | null)[];
  leader: PlayerId;
  trick: Play[];
  tricksWon: number[];
  tricks: { plays: Play[]; winner: PlayerId }[];
}

export type Style = "cautious" | "balanced" | "aggressive";
export type Algorithm = "A" | "B" | "C" | "D";
export type Inference = "none" | "voids" | "voids+bids";

/** The parameter model of PRD 4.2. */
export interface Profile {
  level: BotLevel;
  bid: { method: "heuristic" | "simulate"; bias: number; noise: number };
  play: {
    method: "heuristic" | "montecarlo";
    algorithm: Algorithm;
    /** Simulations per decision; a count, so the strength does not depend on the device. */
    rollouts: number;
    exploration: number;
    inference: Inference;
    /** Variant C solves exactly from this many cards per hand on. */
    endgameCards: number;
    mistakeRate: number;
    style: Style;
    reward: "binary" | "points";
    /** Only a guard against outliers on slow devices. */
    timeLimitMs: number;
  };
  trump: { method: "count" };
}

export type Decision = "trump" | "bid" | "card";
