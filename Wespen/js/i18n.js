/** All visible texts in German and English. Code shows text only through these keys. */
/** @import { Language } from "./types" */

export const TEXTS = Object.freeze({
  de: {
    roll: "Würfeln",
    version: "Version",
    theme: "Farbthema wechseln",
    language: "Sprache wechseln",
  },
  en: {
    roll: "Roll",
    version: "Version",
    theme: "Change color theme",
    language: "Change language",
  },
});

/** @typedef {keyof typeof TEXTS.de} TextKey */

/** Language of the device, German or English. @param {readonly string[]} [languages] @returns {Language} */
export function deviceLanguage(languages = globalThis.navigator?.languages ?? []) {
  return languages.some((language) => language.toLowerCase().startsWith("de")) ? "de" : "en";
}

/** @param {Language} language @returns {(key: TextKey) => string} */
export const translator = (language) => (key) => TEXTS[language][key];
