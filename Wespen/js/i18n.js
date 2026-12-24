/** All visible texts in German and English. Code shows text only through these keys. */
/** @import { Card, Language } from "./types" */
import { stingsOf } from "./cards.js";

export const TEXTS = Object.freeze({
  de: {
    title: "6 Wespen sind zu viel",
    shortTitle: "6 Wespen",
    card: "Karte {card}, {n} Wespen",
    cardOne: "Karte {card}, 1 Wespe",
    hiddenCard: "Verdeckte Karte",
    inOrder: "{card}, wird als {n}. angelegt",
    you: "Du",
    bot: "Bot {n}",
    round: "Durchgang {round}",
    turn: "Runde {turn} von {of}",
    nest: "Nest {n}",
    total: "Stand {n}",
    stings: "Stiche",
    rowStings: "{n} Stiche in Reihe {row}",
    row: "Reihe {row}",
    takeRow: "Reihe {row} nehmen, {n} Stiche",
    hand: "Deine Karten",
    scoreTitle: "Spielstand",
    name: "Name",
    nestHead: "Nest",
    totalHead: "Stand",
    goal: "Das Spiel endet, wenn jemand {target} Stiche hat. Die wenigsten gewinnen.",
    chooseCard: "Wähle eine Karte",
    chooseRow: "Zu niedrig: Reihe wählen",
    revealed: "Aufgedeckt: die niedrigste zuerst",
    placing: "{name}: {card} an Reihe {row}",
    takes: "{name} nimmt Reihe {row}: +{n}",
    youTake: "Du nimmst Reihe {row}: +{n}",
    botChooses: "{name} wählt eine Reihe",
    roundOver: "Durchgang {round} beendet",
    gameOver: "Spiel beendet",
    thisRound: "Stiche",
    place: "Platz",
    next: "Weiter",
    newGame: "Neues Spiel",
    newGameQuestion: "Das laufende Spiel wird beendet.",
    cancel: "Weiterspielen",
    version: "Version {n}",
    language: "EN, auf Englisch umschalten",
  },
  en: {
    title: "6 Wasps Are Too Many",
    shortTitle: "6 Wasps",
    card: "Card {card}, {n} wasps",
    cardOne: "Card {card}, 1 wasp",
    hiddenCard: "Hidden card",
    inOrder: "{card}, number {n} to be placed",
    you: "You",
    bot: "Bot {n}",
    round: "Round {round}",
    turn: "Turn {turn} of {of}",
    nest: "Nest {n}",
    total: "Total {n}",
    stings: "Stings",
    rowStings: "{n} stings in row {row}",
    row: "Row {row}",
    takeRow: "Take row {row}, {n} stings",
    hand: "Your cards",
    scoreTitle: "Score",
    name: "Name",
    nestHead: "Nest",
    totalHead: "Total",
    goal: "The game ends when somebody has {target} stings. The fewest win.",
    chooseCard: "Choose a card",
    chooseRow: "Too low: choose a row",
    revealed: "Revealed: the lowest goes first",
    placing: "{name}: {card} to row {row}",
    takes: "{name} takes row {row}: +{n}",
    youTake: "You take row {row}: +{n}",
    botChooses: "{name} chooses a row",
    roundOver: "Round {round} is over",
    gameOver: "Game over",
    thisRound: "Stings",
    place: "Place",
    next: "Continue",
    newGame: "New game",
    newGameQuestion: "This ends the current game.",
    cancel: "Keep playing",
    version: "Version {n}",
    language: "DE, switch to German",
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

/** @param {number} player @param {Translate} t */
export const playerName = (player, t) => (player === 0 ? t("you") : t("bot", { n: player }));
