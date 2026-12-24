/**
 * Keeps the settings in localStorage. Every access may fail (private mode, blocked or full storage);
 * the app then goes on without saving.
 */
/** @import { Settings } from "./types" */
import { DEFAULT_SETTINGS, LANGUAGE_OPTIONS, STORAGE_PREFIX, THEME_OPTIONS } from "./config.js";

const KEY = STORAGE_PREFIX + "settings";

/** @param {() => Pick<Storage, "getItem" | "setItem">} [backend] */
export function createStorage(backend = () => globalThis.localStorage) {
  return {
    /** @returns {Settings} */
    loadSettings() {
      try {
        const stored = JSON.parse(backend().getItem(KEY) ?? "{}");
        return {
          theme: THEME_OPTIONS.includes(stored.theme) ? stored.theme : DEFAULT_SETTINGS.theme,
          language: LANGUAGE_OPTIONS.includes(stored.language) ? stored.language : DEFAULT_SETTINGS.language,
        };
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    },
    /** @param {Settings} settings */
    saveSettings(settings) {
      try {
        backend().setItem(KEY, JSON.stringify(settings));
      } catch {
        // Saving is optional.
      }
    },
  };
}
