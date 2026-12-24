/**
 * Keeps settings, the running game and finished games in localStorage (PRD 6). Every access may fail
 * (private mode, blocked or full storage); the game then goes on without saving.
 */
/** @import { GameState, Settings } from "./types" */
import { DEFAULT_SETTINGS, PLAYERS, ROWS, SETTING_OPTIONS, STORAGE_PREFIX } from "./config.js";
import { restore, serialize } from "./state.js";

export const KEYS = Object.freeze({
  settings: `${STORAGE_PREFIX}settings`, game: `${STORAGE_PREFIX}game`, results: `${STORAGE_PREFIX}results`,
});
const MAX_RESULTS = 500;

/** @param {() => Pick<Storage, "getItem" | "setItem">} [backend] */
export function createStorage(backend = () => globalThis.localStorage) {
  /** @param {string} key @returns {any} null if there is nothing usable */
  function read(key) {
    try {
      return JSON.parse(backend().getItem(key) ?? "null");
    } catch {
      return null;
    }
  }
  /** @param {string} key @param {string} value */
  function write(key, value) {
    try {
      backend().setItem(key, value);
    } catch {
      // Saving is optional.
    }
  }

  return {
    /** Stored settings; unknown or impossible values give the default. @returns {Settings} */
    loadSettings() {
      const stored = read(KEYS.settings) ?? {};
      const known = Object.entries(SETTING_OPTIONS).filter(([key, options]) => /** @type {readonly unknown[]} */ (options).includes(stored[key]));
      return { ...DEFAULT_SETTINGS, ...Object.fromEntries(known.map(([key]) => [key, stored[key]])) };
    },
    /** @param {Settings} settings */
    saveSettings: (settings) => write(KEYS.settings, JSON.stringify(settings)),
    /** The game that was running, or null. @returns {GameState | null} */
    loadGame() {
      try {
        const state = restore(JSON.stringify(read(KEYS.game)));
        const complete = state.hands.length === PLAYERS && state.rows.length === ROWS && state.totals.length === PLAYERS
          && state.chosen.length === PLAYERS && state.nests.length === PLAYERS && Array.isArray(state.queue)
          && Array.isArray(state.history) && SETTING_OPTIONS.level.includes(state.level) && typeof state.phase === "string";
        return complete ? state : null;
      } catch {
        return null;
      }
    },
    /** @param {GameState} state */
    saveGame: (state) => write(KEYS.game, serialize(state)),
    /** Keeps what a later statistic needs (PRD 9). @param {GameState} state a finished game */
    addResult(state) {
      const results = read(KEYS.results);
      const { seed, level, history, totals } = state;
      const entry = { finished: new Date().toISOString(), seed, level, history, totals };
      write(KEYS.results, JSON.stringify([...(Array.isArray(results) ? results : []), entry].slice(-MAX_RESULTS)));
    },
  };
}
