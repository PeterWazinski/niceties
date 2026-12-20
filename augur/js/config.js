/** @import { BotLevel, BotSpeed, RoundCount, Settings, Suit, Theme, WizardLead } from "./types" */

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
/** @type {readonly Theme[]} */
export const THEME_OPTIONS = Object.freeze(["navy", "darkgreen"]);

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  rounds: 10,
  level: "intermediate",
  dealerRule: true,
  wizardLead: "nextSuit",
  speed: "normal",
  theme: "navy",
  language: null,
});
