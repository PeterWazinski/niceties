/**
 * Keeps settings, the running game and finished games in localStorage (PRD 6). Every access may
 * fail (private mode, blocked or full storage); the game then simply goes on without it.
 */
/** @import { GameState, Settings } from "./types" */
import { DEFAULT_SETTINGS, LEVEL_OPTIONS, ROUND_OPTIONS, SPEED_OPTIONS, THEME_OPTIONS, WIZARD_LEAD_OPTIONS } from "./config.js";
import { restore, serialize } from "./state.js";

export const KEYS = Object.freeze({ settings: "augur.settings", game: "augur.game", results: "augur.results" });
const MAX_RESULTS = 500;

/** What may be stored for each setting. */
const ALLOWED = /** @type {Record<keyof Settings, readonly unknown[]>} */ ({
  rounds: ROUND_OPTIONS, level: LEVEL_OPTIONS, dealerRule: [true, false], wizardLead: WIZARD_LEAD_OPTIONS, headband: [true, false],
  speed: SPEED_OPTIONS, theme: THEME_OPTIONS, language: ["de", "en", null],
});

/** @param {() => Pick<Storage, "getItem" | "setItem">} [backend] */
export function createStorage(backend = () => globalThis.localStorage) {
  /** @param {string} key @returns {string | null} */
  function read(key) {
    try {
      return backend().getItem(key);
    } catch {
      return null;
    }
  }
  /** @param {string} key @param {string} value */
  function write(key, value) {
    try {
      backend().setItem(key, value);
    } catch {
      // Without storage there is nothing to do.
    }
  }
  /** @param {string} key @returns {any} */
  function readJson(key) {
    try {
      return JSON.parse(read(key) ?? "null");
    } catch {
      return null;
    }
  }

  return {
    /** Stored settings; unknown or impossible values are left out. @returns {Partial<Settings>} */
    loadSettings() {
      const stored = readJson(KEYS.settings) ?? {};
      return Object.fromEntries(Object.keys(DEFAULT_SETTINGS)
        .filter((key) => ALLOWED[/** @type {keyof Settings} */ (key)].includes(stored[key]))
        .map((key) => [key, stored[key]]));
    },
    /** @param {Settings} settings */
    saveSettings: (settings) => write(KEYS.settings, JSON.stringify(settings)),
    /** @returns {GameState | null} */
    loadGame() {
      try {
        const state = restore(read(KEYS.game) ?? "null");
        const complete = state.hands?.length === 4 && state.totals?.length === 4
          && ALLOWED.rounds.includes(state.settings?.rounds) && typeof state.phase === "string";
        return complete ? state : null;
      } catch {
        return null;
      }
    },
    /** @param {GameState} state */
    saveGame: (state) => write(KEYS.game, serialize(state)),
    /** Keeps what a later statistic needs (release 2). @param {GameState} state a finished game */
    addResult(state) {
      const results = readJson(KEYS.results);
      const entry = {
        finished: new Date().toISOString(), seed: state.seed, settings: state.settings,
        rounds: state.history, totals: state.totals,
      };
      write(KEYS.results, JSON.stringify([...(Array.isArray(results) ? results : []), entry].slice(-MAX_RESULTS)));
    },
  };
}
