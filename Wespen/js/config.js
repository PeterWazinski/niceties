/** Settings and constants. Pure data, no DOM. */
/** @import { Language, Level, Pace, Settings, Speed } from "./types" */

/** Same number as VERSION in sw.js (checked by tests/unit/pwa.test.js and tools/check-version.mjs). */
export const APP_VERSION = "5";

/** Players in release 1. The logic takes the number from the game state, never from here. */
export const PLAYERS = 4;
export const HUMAN = 0;
export const HAND_SIZE = 10;
export const ROWS = 4;
/** A row holds five cards; the sixth takes them. */
export const ROW_SIZE = 5;
/** The game ends after the round in which somebody reaches this many stings. */
export const TARGET = 66;

/** @type {readonly Language[]} */
export const LANGUAGE_OPTIONS = Object.freeze(["de", "en"]);

/** @type {readonly Level[]} */
export const LEVEL_OPTIONS = Object.freeze(["easy", "medium", "hard"]);
/** @type {readonly Speed[]} */
export const SPEED_OPTIONS = Object.freeze(["slow", "normal", "fast"]);

/** How many courses of play a bot simulates for a card; this alone makes the difficulty (PRD 4.3). @type {Readonly<Record<Level, number>>} */
export const SIMULATIONS = Object.freeze({ easy: 20, medium: 100, hard: 1000 });

/** All values a setting may have. */
export const SETTING_OPTIONS = Object.freeze({
  counter: Object.freeze([true, false]), level: LEVEL_OPTIONS, speed: SPEED_OPTIONS, language: LANGUAGE_OPTIONS,
});

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  counter: false,
  level: "medium",
  speed: "normal",
  language: null,
});

/** @type {Pace} */
const NORMAL = { flip: 400, reveal: 900, think: 900, mark: 450, fly: 550, alarm: 550, collect: 800, settle: 400, rest: 300 };

/** @param {number} factor @returns {Readonly<Pace>} */
function pace(factor) {
  const times = { ...NORMAL };
  for (const step of /** @type {(keyof Pace)[]} */ (Object.keys(times))) times[step] = Math.round(times[step] * factor);
  return Object.freeze(times);
}

/** How long every step of a turn takes, in ms (PRD 5.3). @type {Readonly<Record<Speed, Readonly<Pace>>>} */
export const PACES = Object.freeze({ slow: pace(1.6), normal: pace(1), fast: pace(0.45) });
/** For tests: no pauses at all. */
export const INSTANT = pace(0);

/** Prefix of every localStorage key of this app. */
export const STORAGE_PREFIX = "wespen.";
