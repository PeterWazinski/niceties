/** One simulated game between four bots; used by tools/bot-eval.mjs and its tests. */
/** @import { BotLevel, Profile, Style, Algorithm } from "../../js/types" */
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { apply, createGame, currentPlayer } from "../../js/state.js";
import { botSeed, decide } from "../../js/bots/bot.js";
import { profileFor, STYLE_BIAS } from "../../js/bots/profiles.js";
import { playerView } from "../../js/bots/view.js";
import { ranking } from "../../js/scoring.js";

export const COLUMNS = ["game", "seed", "round", "seat", "entry", "level", "style", "variant", "rollouts",
  "bid", "tricks", "points", "total", "rank", "ms"];

/**
 * @typedef {{ level: BotLevel, style: Style, variant: Algorithm | "" }} Entry one of the four contestants
 * @typedef {{ entries: Entry[], rounds: number, seed: number, rollouts?: number,
 *   dealerRule?: boolean, wizardLead?: "nextSuit" | "free" }} Config
 */

/** `level[:style[:variant]]`, e.g. `expert:cautious:C`. @param {string} text @returns {Entry} */
export function parseEntry(text) {
  const [level, style = "balanced", variant = ""] = text.split(":");
  if (!["beginner", "intermediate", "expert"].includes(level)) throw new Error(`unknown level "${level}"`);
  if (!["cautious", "balanced", "aggressive"].includes(style)) throw new Error(`unknown style "${style}"`);
  if (!["", "A", "B", "C", "D"].includes(variant)) throw new Error(`unknown variant "${variant}"`);
  return /** @type {Entry} */ ({ level, style, variant });
}

/** @param {Entry} entry @param {number} [rollouts] replaces the budget of searching profiles @returns {Profile} */
export function entryProfile(entry, rollouts) {
  const profile = profileFor(entry.level, entry.style);
  // The budget is the number of rollouts alone, so that every computer gets the same result.
  profile.play.timeLimitMs = Infinity;
  if (rollouts !== undefined && profile.play.rollouts > 0) profile.play.rollouts = rollouts;
  if (entry.variant) {
    // Comparing variants (PRD 4.6): each one complete, A without inference and simulated bids.
    profile.play.method = "montecarlo";
    profile.play.algorithm = entry.variant;
    if (entry.variant === "A") {
      profile.play.inference = "none";
      profile.bid.method = "heuristic";
      profile.bid.bias = STYLE_BIAS[entry.style];
    }
  }
  return profile;
}

/**
 * Game `game` of a series. Every four games share their deals, and the contestants move one seat
 * further each time, so that everybody plays every hand once.
 * @param {Config} config
 * @param {number} game
 * @returns {(string | number)[][]} one row per round and seat, in the order of COLUMNS
 */
export function playGame(config, game) {
  const seed = config.seed + Math.floor(game / 4);
  const entryAt = (/** @type {number} */ seat) => (seat + game) % 4;
  const profiles = [0, 1, 2, 3].map((seat) => entryProfile(config.entries[entryAt(seat)], config.rollouts));
  let state = createGame({
    ...DEFAULT_SETTINGS,
    rounds: /** @type {3 | 10 | 15} */ (config.rounds),
    dealerRule: config.dealerRule ?? DEFAULT_SETTINGS.dealerRule,
    wizardLead: config.wizardLead ?? DEFAULT_SETTINGS.wizardLead,
  }, seed);
  /** @type {number[][]} */
  let ms = [[0, 0, 0, 0]];

  while (state.phase !== "GAME_OVER") {
    const player = currentPlayer(state);
    if (player === null) {
      state = apply(state, { type: "next" });
      if (state.history.length === ms.length) ms.push([0, 0, 0, 0]);
      continue;
    }
    const kind = state.phase === "CHOOSE_TRUMP" ? "trump" : state.phase === "BID" ? "bid" : "card";
    const start = performance.now();
    const value = decide(kind, playerView(state, player), profiles[player], botSeed(state, player, kind));
    ms[state.history.length][player] += performance.now() - start;
    state = apply(state, kind === "trump" ? { type: "chooseTrump", player, suit: /** @type {any} */ (value) }
      : kind === "bid" ? { type: "bid", player, value: /** @type {number} */ (value) }
      : { type: "play", player, card: /** @type {number} */ (value) });
  }

  const ranks = ranking(state.totals);
  return state.history.flatMap((round, i) => [0, 1, 2, 3].map((seat) => {
    const entry = entryAt(seat);
    const { level, style, variant } = config.entries[entry];
    return [game, seed, round.round, seat, entry, level, style, variant || profiles[seat].play.algorithm,
      profiles[seat].play.rollouts, round.bids[seat], round.won[seat], round.points[seat], state.totals[seat],
      /** @type {{ rank: number }} */ (ranks.find((r) => r.player === seat)).rank, Math.round(ms[i][seat])];
  }));
}
