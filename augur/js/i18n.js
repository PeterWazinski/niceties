/** All texts of the interface in German and English (PRD 5.5). */
/** @import { Language } from "./types" */

const de = {
  round: "Runde {n} / {of}", trump: "Trumpf", noTrump: "ohne Trumpf", led: "Angespielte Farbe",
  none: "–", you: "Du", bot: "Bot {n}",
  dealer: "Geber",
  spades: "Pik", hearts: "Herz", diamonds: "Karo", clubs: "Kreuz", wizard: "Zauberer", jester: "Narr",
  rank11: "Bube", rank12: "Dame", rank13: "König", rank14: "Ass", suitCard: "{suit} {rank}",
  yourTurn: "Du bist dran", yourBid: "Deine Ansage", yourTrump: "Wähle den Trumpf", thinking: "{name} ist am Zug",
  roundOver: "Runde beendet", gameOver: "Spielende",
  won: "{won} von {bid} Stichen", wonNoBid: "noch keine Ansage", hand: "Deine Karten",
  history: "Stichübersicht", language: "Sprache", rules: "Regeln", settings: "Einstellungen",
  mustFollow: "Du musst {suit} bedienen.",
  bidTitle: "Wie viele Stiche machst du?", bidTitleRound: "Wie viele Stiche machst du in Runde {n}?",
  bidDealer: "Du bist der Geber und sagst als 4. an.", bidsSum: "Bisher angesagt: {n} Stiche", bidsSumOne: "Bisher angesagt: 1 Stich",
  indexWizard: "Z", indexJester: "N", index11: "B", index12: "D", index13: "K", index14: "A",
  blocked: "{value} ist nicht erlaubt: Die Summe darf nicht {round} ergeben (Geberregel).",
  trumpTitle: "Ein Zauberer wurde aufgedeckt. Wähle den Trumpf.",
  roundTitle: "Ergebnis Runde {n}", player: "Spieler", bid: "Ansage", tricks: "Stiche", points: "Punkte",
  total: "Gesamt", next: "Weiter", place: "Platz", youWin: "Du hast gewonnen!", winner: "{name} gewinnt.", winners: "Gleichstand: {names} gewinnen.",
  newGame: "Neues Spiel", close: "Schließen", resume: "Weiterspielen",
  confirmTitle: "Spiel läuft – neu beginnen?", confirmText: "Der bisherige Spielstand geht verloren.",
  historyEmpty: "In dieser Runde wurde noch kein Stich beendet.", takes: "{name} gewinnt",
  rounds: "Rundenzahl", level: "Gegner", easy: "Leicht", medium: "Mittel", hard: "Schwer", beginner: "Anfänger", intermediate: "Fortgeschritten",
  expert: "Experte", dealerRule: "Geberregel", on: "an", off: "aus", wizardLead: "Zauberer zuerst",
  nextSuit: "nächste Farbkarte bestimmt", free: "frei", speed: "Bot-Tempo", slow: "langsam", normal: "normal",
  fast: "schnell", theme: "Farbthema", navy: "Navy", darkgreen: "Dunkelgrün",
  nextGame: "Regeln und Gegner gelten ab dem nächsten Spiel.", explain: "Regel erklären",
  bubbleLeft: "noch {n}", bubbleExact: "genau", bubbleOver: "{n} zu viel",
  scoreTitle: "Spielstand", botShort: "B{n}",
  headband: "Stirnrunde", hiddenCard: "Verdeckte Karte",
  headbandNote: "Stirnrunde: Du siehst die Karten der anderen, aber nicht deine eigene.",
  keys: "Tastatur: N neues Spiel · S Einstellungen · H Regeln · Esc schließt ein Fenster",
  credits: "Credits", creditsCards: "Spielkarten von Adrian Kennard (RevK), Lizenz", creditsOwn:
    "Zauberer, Narren, Kartenrückseite und Bussard: eigene Zeichnungen. Schrift Cormorant SC (Catharsis Fonts): SIL Open Font License 1.1.",
  activeTitle: "In diesem Spiel gilt", activeNote: "Änderungen gelten ab dem nächsten Spiel.",
  active: "aktiv", contents: "Inhalt", resumeTitle: "Es läuft noch ein Spiel", resumeGame: "Fortsetzen",
  general: "Allgemein", houseRules: "Hausregeln", bots: "Bots",
  resumeText: "Runde {n} von {of}. Möchtest du weiterspielen?",
  botError: "Der Bot konnte nicht rechnen.",
};

/** @type {typeof de} */
const en = {
  round: "Round {n} / {of}", trump: "Trump", noTrump: "no trump", led: "Suit to follow",
  none: "–", you: "You", bot: "Bot {n}",
  dealer: "Dealer",
  spades: "Spades", hearts: "Hearts", diamonds: "Diamonds", clubs: "Clubs", wizard: "Wizard", jester: "Jester",
  rank11: "Jack", rank12: "Queen", rank13: "King", rank14: "Ace", suitCard: "{rank} of {suit}",
  yourTurn: "Your turn", yourBid: "Your bid", yourTrump: "Choose the trump", thinking: "{name} to move",
  roundOver: "Round over", gameOver: "Game over",
  won: "{won} of {bid} tricks", wonNoBid: "no bid yet", hand: "Your cards",
  history: "Tricks", language: "Language", rules: "Rules", settings: "Settings",
  mustFollow: "You have to follow {suit}.",
  bidTitle: "How many tricks will you take?", bidTitleRound: "How many tricks will you take in round {n}?",
  bidDealer: "You are the dealer and bid 4th.", bidsSum: "Bids so far: {n} tricks", bidsSumOne: "Bids so far: 1 trick",
  indexWizard: "W", indexJester: "J", index11: "J", index12: "Q", index13: "K", index14: "A",
  blocked: "{value} is not allowed: the bids must not add up to {round} (dealer rule).",
  trumpTitle: "A wizard was turned up. Choose the trump.",
  roundTitle: "Result of round {n}", player: "Player", bid: "Bid", tricks: "Tricks", points: "Points",
  total: "Total", next: "Continue", place: "Rank", youWin: "You win!", winner: "{name} wins.", winners: "A tie: {names} win.",
  newGame: "New game", close: "Close", resume: "Keep playing",
  confirmTitle: "A game is running – start a new one?", confirmText: "The current game will be lost.",
  historyEmpty: "No trick of this round is finished yet.", takes: "{name} takes it",
  rounds: "Rounds", level: "Opponents", easy: "Easy", medium: "Medium", hard: "Hard", beginner: "Beginner", intermediate: "Advanced",
  expert: "Expert", dealerRule: "Dealer rule", on: "on", off: "off", wizardLead: "Wizard led",
  nextSuit: "next suit card decides", free: "free", speed: "Bot speed", slow: "slow", normal: "normal",
  fast: "fast", theme: "Colour theme", navy: "Navy", darkgreen: "Dark green",
  nextGame: "Rules and opponents apply from the next game.", explain: "Explain this rule",
  bubbleLeft: "{n} to go", bubbleExact: "exactly", bubbleOver: "{n} too many",
  scoreTitle: "Score", botShort: "B{n}",
  headband: "Forehead round", hiddenCard: "Hidden card",
  headbandNote: "Forehead round: you see the cards of the others, but not your own.",
  keys: "Keyboard: N new game · S settings · H rules · Esc closes a window",
  credits: "Credits", creditsCards: "Playing cards by Adrian Kennard (RevK), licence", creditsOwn:
    "Wizards, jesters, card back and buzzard: our own drawings. Font Cormorant SC (Catharsis Fonts): SIL Open Font License 1.1.",
  activeTitle: "In this game", activeNote: "Changes apply from the next game.",
  active: "active", contents: "Contents", resumeTitle: "A game is still running", resumeGame: "Continue",
  general: "General", houseRules: "House rules", bots: "Bots",
  resumeText: "Round {n} of {of}. Do you want to go on?",
  botError: "The bot could not compute its move.",
};

export const TEXTS = Object.freeze({ de, en });

/** @param {string | undefined} deviceLanguage e.g. "de-DE" @returns {Language} */
export const deviceLanguage = (deviceLanguage) => (deviceLanguage?.toLowerCase().startsWith("de") ? "de" : "en");

/**
 * @param {Language} lang
 * @returns {(key: keyof typeof de, values?: Record<string, string | number>) => string}
 */
export const translator = (lang) => (key, values = {}) =>
  TEXTS[lang][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
