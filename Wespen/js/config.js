/** Settings and constants. Pure data, no DOM. */
/** @import { Settings, Language } from "./types" */

/** Same number as VERSION in sw.js (checked by tests/unit/pwa.test.js and tools/check-version.mjs). */
export const APP_VERSION = "1";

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

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  language: null,
});

/** Pauses in ms, so that every step can be followed. @type {Readonly<{ reveal: number, place: number, take: number }>} */
export const PACE = Object.freeze({ reveal: 800, place: 800, take: 800 });

/** Prefix of every localStorage key of this app. */
export const STORAGE_PREFIX = "wespen.";
