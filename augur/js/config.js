/** @import { BotLevel, BotSpeed, RoundCount, Settings, Suit, Theme, WizardLead } from "./types" */

/** Shown at the end of the settings; the same as `VERSION` in sw.js (checked by a test). */
export const APP_VERSION = "6";

/** Release shown to players (PRD 3.8); APP_VERSION counts every delivery. */
export const RELEASE = "1.0";

export const PLAYERS = 4;
export const HUMAN = 0;

/** @type {readonly Suit[]} */
export const SUITS = Object.freeze(["spades", "hearts", "diamonds", "clubs"]);

/** @type {readonly RoundCount[]} */
export const ROUND_OPTIONS = Object.freeze([3, 10, 15]);
/** @type {readonly BotLevel[]} */
export const LEVEL_OPTIONS = Object.freeze(["beginner", "intermediate", "expert"]);
/** @type {readonly WizardLead[]} */
export const WIZARD_LEAD_OPTIONS = Object.freeze(["nextSuit", "free"]);
/** @type {readonly BotSpeed[]} */
export const SPEED_OPTIONS = Object.freeze(["slow", "normal", "fast"]);
/** Least time a bot move takes, in ms. Tests may use 0 ("instant"). @type {Readonly<Record<BotSpeed, number>>} */
export const BOT_DELAYS = Object.freeze({ slow: 2000, normal: 1000, fast: 400 });
/** @type {readonly Theme[]} */
export const THEME_OPTIONS = Object.freeze(["navy", "darkgreen"]);

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  rounds: 10,
  level: "intermediate",
  dealerRule: true,
  wizardLead: "nextSuit",
  headband: true,
  speed: "normal",
  theme: "navy",
  language: null,
});
