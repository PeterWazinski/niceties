/** Strength levels and styles of the bots (PRD 4.2, 4.3). Adjusted by the validation in phase 6. */
/** @import { BotLevel, PlayerId, Profile, Style } from "../types" */

/** Without this tilt simulated bids are too low: hit just as often, but worth fewer points. */
export const SIMULATE_BIAS = 0.5;

/** @type {Record<BotLevel, Profile>} */
export const LEVELS = {
  beginner: {
    level: "beginner",
    bid: { method: "heuristic", bias: 0, noise: 0.8 },
    play: {
      method: "heuristic", algorithm: "A", rollouts: 0, exploration: 1.4, inference: "none",
      endgameCards: 0, mistakeRate: 0.22, style: "balanced", reward: "points", timeLimitMs: 2000,
    },
    trump: { method: "count" },
  },
  // The middle between beginner and expert (validation, phase 6): a search with a small budget.
  intermediate: {
    level: "intermediate",
    bid: { method: "heuristic", bias: 0, noise: 0.2 },
    play: {
      method: "montecarlo", algorithm: "D", rollouts: 20, exploration: 1.4, inference: "voids",
      endgameCards: 0, mistakeRate: 0, style: "balanced", reward: "points", timeLimitMs: 2000,
    },
    trump: { method: "count" },
  },
  expert: {
    level: "expert",
    bid: { method: "simulate", bias: SIMULATE_BIAS, noise: 0 },
    play: {
      method: "montecarlo", algorithm: "D", rollouts: 4000, exploration: 1.4, inference: "voids+bids",
      endgameCards: 3, mistakeRate: 0, style: "balanced", reward: "points", timeLimitMs: 2000,
    },
    trump: { method: "count" },
  },
};

/** The styles share the computing budget and differ only in how they bid and play. */
export const STYLE_BIAS = Object.freeze({ cautious: -0.4, balanced: 0, aggressive: 0.4 });

/** Seat 1 (left), 2 (top), 3 (right). @type {Readonly<Record<number, Style>>} */
export const SEAT_STYLES = Object.freeze({ 1: "cautious", 2: "balanced", 3: "aggressive" });

/** @param {BotLevel} level @param {Style} style @returns {Profile} */
export function profileFor(level, style) {
  const profile = structuredClone(LEVELS[level]);
  profile.play.style = style;
  profile.bid.bias += STYLE_BIAS[style];
  return profile;
}

/** @param {BotLevel} level @param {PlayerId} seat of a bot */
export const seatProfile = (level, seat) => profileFor(level, SEAT_STYLES[seat] ?? "balanced");
