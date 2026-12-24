/** Settings and constants. Pure data, no DOM. */
/** @import { Settings, Theme, Language } from "./types" */

/** Same number as VERSION in sw.js (checked by tests/unit/pwa.test.js and tools/check-version.mjs). */
export const APP_VERSION = "1";

/** @type {readonly Theme[]} */
export const THEME_OPTIONS = Object.freeze(["navy", "darkgreen"]);
/** @type {readonly Language[]} */
export const LANGUAGE_OPTIONS = Object.freeze(["de", "en"]);

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  theme: "navy",
  language: null,
});

/** Prefix of every localStorage key of this app. */
export const STORAGE_PREFIX = "__SLUG__.";
