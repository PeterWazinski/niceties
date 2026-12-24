/** All visible texts in German and English. Code shows text only through these keys. */
/** @import { Card, Language } from "./types" */
import { stingsOf } from "./cards.js";

export const TEXTS = Object.freeze({
  de: {
    roll: "Würfeln",
    version: "Version",
    language: "Sprache wechseln",
    card: "Karte {card}, {n} Wespen",
    cardOne: "Karte {card}, 1 Wespe",
  },
  en: {
    roll: "Roll",
    version: "Version",
    language: "Change language",
    card: "Card {card}, {n} wasps",
    cardOne: "Card {card}, 1 wasp",
  },
});

/** @typedef {keyof typeof TEXTS.de} TextKey */
/** @typedef {(key: TextKey, values?: Record<string, string | number>) => string} Translate */

/** Language of the device, German or English. @param {readonly string[]} [languages] @returns {Language} */
export function deviceLanguage(languages = globalThis.navigator?.languages ?? []) {
  return languages.some((language) => language.toLowerCase().startsWith("de")) ? "de" : "en";
}

/** `{name}` in a text is replaced by the value of that name. @param {Language} language @returns {Translate} */
export const translator = (language) => (key, values = {}) =>
  TEXTS[language][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name]));

/** @param {Card} card @param {Translate} t */
export const cardName = (card, t) => (stingsOf(card) === 1 ? t("cardOne", { card }) : t("card", { card, n: stingsOf(card) }));
