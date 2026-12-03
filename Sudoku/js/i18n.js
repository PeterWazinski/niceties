// Texts of the app per language (PRD 3.8), pure: no DOM, no state. Every visible and
// screen-reader text lives here, so a language is one table. A value is a string or a
// function of named values; t() picks the table and falls back to English.

export const LANGS = ["en", "de"];
export const DEFAULT_LANG = "en";
export const isLang = (x) => LANGS.includes(x);

// Device language → app language: "de", "de-DE", "de-AT" … → German, anything else English.
export function detectLang(languages) {
  const first = (languages || []).find((l) => typeof l === "string" && l);
  return first && first.toLowerCase().startsWith("de") ? "de" : "en";
}

// "a", "a and b", "a, b and c" (`and` per language)
const joinWith = (and) => (xs) => (xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${and} ` + xs[xs.length - 1]);

const listEn = joinWith("and");

// Unit indices as in grid.js: 0-8 rows, 9-17 columns, 18-26 boxes.
const EN = {
  // header, status row, tool row, panels
  "newGame": "New Game",
  "level": "Level",
  "mistakes": "Mistakes",
  "colours": "Colours",
  "board": "Sudoku board",
  "numbers": "Numbers",
  "preparing": "Preparing puzzle…",
  "hint": "Hint",
  "coach": "Coach",
  "close": "Close",
  "next": "Next",
  "fill": "Fill",
  "help": ({ n, max }) => `Help: ${n} of ${max} used`,
  "tip": "Tip: hold a number to add a note",
  "cancel": "Cancel",
  "ok": "OK",
  // globe button: code of the current language, its accessible name, announcement
  "lang.code": "EN",
  "lang.label": "EN – Language: English. Switch to German",
  "lang.name": "English",

  // display names of the levels (ids stay beginner / expert / master)
  "level.beginner": "Youngling",
  "level.expert": "Padawan",
  "level.master": "Jedi",

  "scheme.bw": "Black & White",
  "scheme.starwars": "Star Wars",
  "scheme.blue": "Blue",
  "scheme.sepia": "Sepia",
  "scheme.dark": "Dark",
  "scheme.forest": "Forest",
  "scheme.rainbow": "Rainbow",

  // dialogs
  "dlg.mistake.title": ({ n, max }) => `Mistake ${n}/${max}`,
  "dlg.lost.title": "You lost the game.",
  "dlg.lost.primary": "Play Again",
  "dlg.solved.title": "Solved!",
  "dlg.confirm.title": "Abandon this game?",
  "dlg.confirm.text": "Your progress in this game will be lost.",

  // notices under the board
  "notice.blocked": "Fix or clear the red digit first.",
  "notice.clear": "Tap the same digit again to clear it.",

  // cell labels (screen readers)
  "cell.pos": ({ r, c }) => `row ${r}, column ${c}`,
  "cell.given": "given",
  "cell.wrong": "wrong",
  "cell.correct": "correct",
  "cell.empty": "empty",
  "cell.notes": ({ digits }) => `notes ${digits}`,
  "cell.cands": ({ digits }) => `candidates ${digits}`,
  "cell.removed": ({ digits }) => `${digits} removed`,
  "cell.ruledOut": "ruled out",
  "cell.blocker": "blocking",

  // announcements (screen readers)
  "say.correct": "Correct.",
  "say.wrong": ({ n, max }) => `Wrong digit. ${n} of ${max} mistakes.`,
  "say.gameOver": "Three mistakes. You lost the game.",
  "say.solved": "Solved!",
  "say.note": "Note added.",
  "say.noteOff": "Note removed.",
  "say.cleared": "Digit cleared.",
  "say.hint": ({ d, where }) => `Hint: ${d} in ${where}.`,
  "say.hintCleared": ({ where }) => `Hint: the wrong digit in ${where} is removed.`,
  "say.coach": ({ d, where }) => `Coach: ${d} in ${where}.`,
  "say.coachCleared": ({ where }) => `The wrong digit in ${where} is removed.`,

  // Coach panel
  "coach.step": ({ k, n }) => `Step ${k} of ${n}`,
  "coach.prep": "This step removes candidates; no cell can be filled yet.",
  "coach.none": "No technique from the list applies here.",

  // technique names (German may get its own later, PRD 3.8)
  "tech.nakedSingle": "Naked Single",
  "tech.hiddenSingle": "Hidden Single",
  "tech.pointing": "Pointing",
  "tech.claiming": "Claiming",
  "tech.nakedPair": "Naked Pair",
  "tech.hiddenPair": "Hidden Pair",
  "tech.nakedTriple": "Naked Triple",
  "tech.hiddenTriple": "Hidden Triple",
  "tech.xWing": "X-Wing",
  "tech.xyWing": "XY-Wing",
  "tech.swordfish": "Swordfish",

  // Coach phrases: names, lists, explanation templates (PRD 3.4.1)
  "coach.cellLong": ({ r, c }) => `row ${r}, column ${c}`,
  "coach.cellShort": ({ r, c }) => `r${r}c${c}`,
  "coach.unit": ({ u }) => (u < 9 ? `row ${u + 1}` : u < 18 ? `column ${u - 8}` : `box ${u - 17}`),
  "coach.list": ({ items }) => listEn(items),
  // "rows 2 and 7", "columns 1, 4 and 8"
  "coach.lines": ({ units }) => (units[0] < 9 ? "rows " : "columns ") + listEn(units.map((u) => String(u < 9 ? u + 1 : u - 8))),
  // parts of an explanation
  "coach.part.look": "Look",
  "coach.part.why": "Why",
  "coach.part.result": "Result",
  // one reason of a proof
  "coach.r.digit": ({ d, from, cells }) => `The ${d} in ${from} rules out ${cells}.`,
  "coach.r.step": ({ k, d, cells }) => `Step ${k} removed the ${d} from ${cells}.`,
  "coach.r.notes": ({ d, cells, tech }) => `You removed the ${d} from ${cells} in your notes (correct: ${tech} proves it).`,
  // naked single
  "coach.ns.look": ({ cell }) => `Look at ${cell}. Which digits can still go there?`,
  "coach.ns.row": ({ digits }) => `Already in its row: ${digits}.`,
  "coach.ns.column": ({ digits }) => `Already in its column: ${digits}.`,
  "coach.ns.box": ({ digits }) => `Already in its box: ${digits}.`,
  "coach.ns.result": ({ d, cell }) => `Only ${d} is left, so ${cell} is ${d}.`,
  // hidden single
  "coach.hs.look": ({ unit, d, n }) => `${unit} still needs a ${d}. It has ${n === 1 ? "one empty cell" : `${n} empty cells`}. Where can the ${d} go?`,
  "coach.hs.result": ({ unit, d, cell }) => `Only ${cell} is left in ${unit}, so it is ${d}.`,
  "coach.t.pointing": ({ box, line, d }) => `In ${box}, the ${d} can only be in ${line}. So the ${d} is removed from the rest of ${line}.`,
  "coach.t.claiming": ({ line, box, d }) => `In ${line}, the ${d} can only be in ${box}. So the ${d} is removed from the rest of ${box}.`,
  "coach.t.nakedSubset": ({ cells, digits, unit, triple }) =>
    `${cells} can only hold ${digits}${triple ? " between them" : ""}. So ${digits} are removed from the other cells of ${unit}.`,
  "coach.t.hiddenSubset": ({ unit, digits, cells }) =>
    `In ${unit}, ${digits} fit only into ${cells}. So all other candidates are removed from these cells.`,
  "coach.t.fish": ({ base, cover, d }) =>
    `In ${base}, the ${d} fits only into ${cover}. So in ${cover} the ${d} must be in ${base}, and it is removed from the rest of ${cover}.`,
  "coach.t.xyWing": ({ P, x, y, A, B, A2, B2, p1, p2, d }) =>
    `${P} can only be ${p1} or ${p2}. If it is ${x}, ${A} must be ${d}; if it is ${y}, ${B} must be ${d}. ` +
    `Either way one of ${A2} and ${B2} is ${d}, so the ${d} is removed from every cell that sees both.`
};

const listDe = joinWith("und");

// German (PRD 3.8). Technique names stay English: the "tech.*" keys are left out on
// purpose and fall back to English (add them here to translate them later).
const DE = {
  "newGame": "Neues Spiel",
  "level": "Stufe",
  "mistakes": "Fehler",
  "colours": "Farben",
  "board": "Sudoku-Spielfeld",
  "numbers": "Zahlen",
  "preparing": "Rätsel wird vorbereitet …",
  "hint": "Hinweis",
  "coach": "Coach",
  "close": "Schließen",
  "next": "Weiter",
  "fill": "Eintragen",
  "help": ({ n, max }) => `Hilfe: ${n} von ${max} genutzt`,
  "tip": "Tipp: Zahl lang drücken für eine Notiz",
  "cancel": "Abbrechen",
  "ok": "OK",
  "lang.code": "DE",
  "lang.label": "DE – Sprache: Deutsch. Auf Englisch umschalten",
  "lang.name": "Deutsch",

  "level.beginner": "Jüngling",
  "level.expert": "Padawan",
  "level.master": "Jedi",

  "scheme.bw": "B/W",
  "scheme.starwars": "Star Wars",
  "scheme.blue": "Blau",
  "scheme.sepia": "Sepia",
  "scheme.dark": "Nacht",
  "scheme.forest": "Wald",
  "scheme.rainbow": "Regenbogen",

  "dlg.mistake.title": ({ n, max }) => `Fehler ${n}/${max}`,
  "dlg.lost.title": "Spiel verloren.",
  "dlg.lost.primary": "Neu spielen",
  "dlg.solved.title": "Gelöst!",
  "dlg.confirm.title": "Spiel beenden?",
  "dlg.confirm.text": "Der Fortschritt in diesem Spiel geht verloren.",

  "notice.blocked": "Zuerst die rote Ziffer korrigieren oder löschen.",
  "notice.clear": "Dieselbe Ziffer noch einmal tippen, um sie zu löschen.",

  "cell.pos": ({ r, c }) => `Reihe ${r}, Spalte ${c}`,
  "cell.given": "vorgegeben",
  "cell.wrong": "falsch",
  "cell.correct": "richtig",
  "cell.empty": "leer",
  "cell.notes": ({ digits }) => `Notizen ${digits}`,
  "cell.cands": ({ digits }) => `Kandidaten ${digits}`,
  "cell.removed": ({ digits }) => `${digits} entfernt`,
  "cell.ruledOut": "ausgeschlossen",
  "cell.blocker": "blockiert",

  "say.correct": "Richtig.",
  "say.wrong": ({ n, max }) => `Falsche Ziffer. ${n} von ${max} Fehlern.`,
  "say.gameOver": "Drei Fehler. Spiel verloren.",
  "say.solved": "Gelöst!",
  "say.note": "Notiz gesetzt.",
  "say.noteOff": "Notiz entfernt.",
  "say.cleared": "Ziffer gelöscht.",
  "say.hint": ({ d, where }) => `Hinweis: ${d} in ${where}.`,
  "say.hintCleared": ({ where }) => `Hinweis: Die falsche Ziffer in ${where} wird entfernt.`,
  "say.coach": ({ d, where }) => `Coach: ${d} in ${where}.`,
  "say.coachCleared": ({ where }) => `Die falsche Ziffer in ${where} wird entfernt.`,

  "coach.step": ({ k, n }) => `Schritt ${k} von ${n}`,
  "coach.prep": "Dieser Schritt entfernt Kandidaten; noch kann kein Feld gefüllt werden.",
  "coach.none": "Hier hilft keine Technik aus der Liste.",

  "coach.cellLong": ({ r, c }) => `Reihe ${r}, Spalte ${c}`,
  "coach.cellShort": ({ r, c }) => `r${r}s${c}`,
  "coach.unit": ({ u }) => (u < 9 ? `Reihe ${u + 1}` : u < 18 ? `Spalte ${u - 8}` : `Block ${u - 17}`),
  "coach.list": ({ items }) => listDe(items),
  // "Reihen 2 und 7", "Spalten 1, 4 und 8"
  "coach.lines": ({ units }) => (units[0] < 9 ? "Reihen " : "Spalten ") + listDe(units.map((u) => String(u < 9 ? u + 1 : u - 8))),
  "coach.part.look": "Schau hin",
  "coach.part.why": "Warum",
  "coach.part.result": "Ergebnis",
  "coach.r.digit": ({ d, from, cells }) => `Die ${d} in ${from} schließt ${cells} aus.`,
  "coach.r.step": ({ k, d, cells }) => `Schritt ${k} hat die ${d} aus ${cells} entfernt.`,
  "coach.r.notes": ({ d, cells, tech }) => `Du hast die ${d} in deinen Notizen bei ${cells} gestrichen (richtig: ${tech} beweist das).`,
  "coach.ns.look": ({ cell }) => `Schau auf ${cell}. Welche Ziffern passen dort noch hinein?`,
  "coach.ns.row": ({ digits }) => `Schon in der Reihe: ${digits}.`,
  "coach.ns.column": ({ digits }) => `Schon in der Spalte: ${digits}.`,
  "coach.ns.box": ({ digits }) => `Schon im Block: ${digits}.`,
  "coach.ns.result": ({ d, cell }) => `Nur die ${d} bleibt übrig, also gehört in ${cell} die ${d}.`,
  "coach.hs.look": ({ unit, d, n }) => `In ${unit} fehlt noch die ${d}. Dort ${n === 1 ? "ist ein Feld" : `sind ${n} Felder`} leer. Wo kann die ${d} hin?`,
  "coach.hs.result": ({ unit, d, cell }) => `In ${unit} bleibt nur ${cell}, also gehört dort die ${d} hin.`,
  "coach.t.pointing": ({ box, line, d }) => `In ${box} kann die ${d} nur in ${line} stehen. Also wird die ${d} aus dem Rest von ${line} entfernt.`,
  "coach.t.claiming": ({ line, box, d }) => `In ${line} kann die ${d} nur in ${box} stehen. Also wird die ${d} aus dem Rest von ${box} entfernt.`,
  "coach.t.nakedSubset": ({ cells, digits, unit, triple }) =>
    `${cells} können${triple ? " zusammen" : ""} nur ${digits} enthalten. Also werden ${digits} aus den anderen Feldern von ${unit} entfernt.`,
  "coach.t.hiddenSubset": ({ unit, digits, cells }) =>
    `In ${unit} passen ${digits} nur in ${cells}. Also werden alle anderen Kandidaten aus diesen Feldern entfernt.`,
  "coach.t.fish": ({ base, cover, d }) =>
    `In den ${base} passt die ${d} nur in die ${cover}. Also steht die ${d} in den ${cover} in diesen ${base.split(" ")[0]} und wird aus dem Rest der ${cover} entfernt.`,
  "coach.t.xyWing": ({ P, x, y, A, B, A2, B2, p1, p2, d }) =>
    `${P} kann nur ${p1} oder ${p2} sein. Ist es ${x}, muss ${A} die ${d} sein; ist es ${y}, muss ${B} die ${d} sein. ` +
    `In jedem Fall ist ${A2} oder ${B2} die ${d}, also wird die ${d} aus jedem Feld entfernt, das beide sieht.`
};

const TABLES = { en: EN, de: DE };

// Text `key` in `lang` with `values`; falls back to English, then to the key itself.
export function t(lang, key, values = {}) {
  const table = TABLES[lang] || EN;
  const v = key in table ? table[key] : EN[key];
  if (v === undefined) return key;
  return typeof v === "function" ? v(values) : v;
}

// For tests: the keys of a language table.
export const keysOf = (lang) => Object.keys(TABLES[lang] || {});
