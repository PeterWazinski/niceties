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
const orEn = joinWith("or");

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
  "fixNotes": "Fix notes",
  "skip": "Skip",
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
  "cell.missing": ({ digits }) => `not in your notes: ${digits}`,
  "cell.label": ({ letter }) => `marked ${letter}`,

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
  "coach.ns.look": ({ cell }) => `Which digits can still go into ${cell}?`,
  "coach.ns.row": ({ digits }) => `Already in its row: ${digits}.`,
  "coach.ns.column": ({ digits }) => `Already in its column: ${digits}.`,
  "coach.ns.box": ({ digits }) => `Already in its box: ${digits}.`,
  "coach.ns.result": ({ d, cell }) => `Only ${d} is left, so ${cell} is ${d}.`,
  // hidden single
  "coach.hs.look": ({ unit, d, n }) => `${unit} still needs a ${d}. It has ${n === 1 ? "one empty cell" : `${n} empty cells`}. Where can the ${d} go?`,
  "coach.hs.result": ({ unit, d, cell }) => `Only ${cell} is left in ${unit}, so it is ${d}.`,
  "coach.check.title": "Check your notes",
  "coach.check.impossible": ({ cell, d, from }) => `${cell} can't be ${d}: there is a ${d} in ${from}.`,
  "coach.check.missing": ({ cell }) => `The correct digit is missing from your notes in ${cell}.`,
  "coach.either": ({ items }) => orEn(items),
  "coach.in": ({ digits, cell }) => `${digits} in ${cell}`,
  "coach.notNoted": ({ items }) => `Not in your notes (dashed): ${items}.`,
  "coach.from": ({ digits, cell }) => `${digits} from ${cell}`,
  "coach.remove": ({ items }) => `Remove: ${items}.`,
  "coach.removeOther": ({ items }) => `Remove all other candidates: ${items}.`,
  "coach.removeDigit": ({ d, cells }) => `Remove the ${d} from ${cells}.`,
  // pointing, claiming
  "coach.lc.look": ({ unit, d }) => `Where can the ${d} go in ${unit}?`,
  "coach.lc.so": ({ unit, d, cells, into }) => `So in ${unit} the ${d} is in ${cells}, all in ${into}.`,
  "coach.lc.result": ({ into, unit, d, cells }) => `Whichever it is, ${into} gets its ${d} inside ${unit}. So remove the ${d} from ${cells}.`,
  // naked pair, triple
  "coach.sub.look": ({ unit, cells }) => `Which digits can ${cells} in ${unit} still hold?`,
  "coach.sub.holds": ({ cell, digits }) => `In ${cell}: only ${digits}.`,
  "coach.sub.so": ({ n, digits }) => `${n === 2 ? "Two cells share just these two" : "Three cells share just these three"} digits, ${digits}, so they are used up there, whichever goes where.`,
  "coach.sub.result": ({ unit, digits }) => `No other cell of ${unit} can be ${digits}.`,
  // hidden pair, triple
  "coach.hid.look": ({ unit, digits }) => `In ${unit}, where can ${digits} go?`,
  "coach.hid.so": ({ digits, cells }) => `So ${digits} must go into ${cells}.`,
  "coach.hid.result": ({ n, digits }) => `These ${n === 2 ? "two" : "three"} cells are taken by ${digits}.`,
  // X-Wing, Swordfish
  "coach.fish.look": ({ base, d }) => `Where can the ${d} go in each of ${base}?`,
  "coach.fish.line": ({ unit, d, cells }) => `In ${unit} the ${d} is in ${cells}.`,
  "coach.fish.result": ({ base, cover, d }) => `${base} each need their own ${d}, in different ones of ${cover}. So together they use up the ${d} of ${cover}.`,
  // XY-Wing
  "coach.xy.cell": ({ letter, cell, digits }) => `${letter} = ${cell} (${digits})`,
  "coach.xy.look": ({ A, B, C }) => `Three cells with two candidates each: ${A}, ${B}, ${C}. B and C each share a row, column or box with A.`,
  "coach.xy.cases": ({ x, y, z }) => `If A is ${x}, B must be ${z}. If A is ${y}, C must be ${z}. Either way, B or C is ${z}.`,
  "coach.xy.result": ({ z }) => `A cell that shares a row, column or box with both B and C can therefore never be ${z}.`
};

const listDe = joinWith("und");
const orDe = joinWith("oder");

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
  "fixNotes": "Korrigieren",
  "skip": "Überspringen",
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
  "cell.missing": ({ digits }) => `nicht in deinen Notizen: ${digits}`,
  "cell.label": ({ letter }) => `Markierung ${letter}`,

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
  "coach.ns.look": ({ cell }) => `Welche Ziffern passen noch in ${cell}?`,
  "coach.ns.row": ({ digits }) => `Schon in der Reihe: ${digits}.`,
  "coach.ns.column": ({ digits }) => `Schon in der Spalte: ${digits}.`,
  "coach.ns.box": ({ digits }) => `Schon im Block: ${digits}.`,
  "coach.ns.result": ({ d, cell }) => `Nur die ${d} bleibt übrig, also gehört in ${cell} die ${d}.`,
  "coach.hs.look": ({ unit, d, n }) => `In ${unit} fehlt noch die ${d}. Dort ${n === 1 ? "ist ein Feld" : `sind ${n} Felder`} leer. Wo kann die ${d} hin?`,
  "coach.hs.result": ({ unit, d, cell }) => `In ${unit} bleibt nur ${cell}, also gehört dort die ${d} hin.`,
  "coach.check.title": "Prüfe deine Notizen",
  "coach.check.impossible": ({ cell, d, from }) => `${cell} kann keine ${d} sein: In ${from} steht schon eine ${d}.`,
  "coach.check.missing": ({ cell }) => `In deinen Notizen zu ${cell} fehlt die richtige Ziffer.`,
  "coach.either": ({ items }) => orDe(items),
  "coach.in": ({ digits, cell }) => `${digits} in ${cell}`,
  "coach.notNoted": ({ items }) => `Nicht in deinen Notizen (gestrichelt): ${items}.`,
  "coach.from": ({ digits, cell }) => `${digits} in ${cell}`,
  "coach.remove": ({ items }) => `Streiche: ${items}.`,
  "coach.removeOther": ({ items }) => `Streiche alle anderen Kandidaten: ${items}.`,
  "coach.removeDigit": ({ d, cells }) => `Streiche die ${d} in ${cells}.`,
  "coach.lc.look": ({ unit, d }) => `Wo kann die ${d} in ${unit} stehen?`,
  "coach.lc.so": ({ unit, d, cells, into }) => `Also steht die ${d} in ${unit} in ${cells}, alle in ${into}.`,
  "coach.lc.result": ({ into, unit, d, cells }) => `Egal in welchem Feld: Die ${d} für ${into} liegt damit in ${unit}. Streiche die ${d} in ${cells}.`,
  "coach.sub.look": ({ unit, cells }) => `Welche Ziffern passen in ${unit} noch in ${cells}?`,
  "coach.sub.holds": ({ cell, digits }) => `In ${cell}: nur ${digits}.`,
  "coach.sub.so": ({ n, digits }) => `${n === 2 ? "Zwei Felder teilen sich nur diese zwei" : "Drei Felder teilen sich nur diese drei"} Ziffern, ${digits}. Sie sind dort vergeben, egal welche wohin kommt.`,
  "coach.sub.result": ({ unit, digits }) => `Kein anderes Feld in ${unit} kann ${digits} sein.`,
  "coach.hid.look": ({ unit, digits }) => `Wo können ${digits} in ${unit} stehen?`,
  "coach.hid.so": ({ digits, cells }) => `Also müssen ${digits} in ${cells} stehen.`,
  "coach.hid.result": ({ n, digits }) => `Diese ${n === 2 ? "zwei" : "drei"} Felder sind mit ${digits} belegt.`,
  "coach.fish.look": ({ base, d }) => `Wo kann die ${d} jeweils in den ${base} stehen?`,
  "coach.fish.line": ({ unit, d, cells }) => `In ${unit} steht die ${d} in ${cells}.`,
  "coach.fish.result": ({ base, cover, d }) => `Die ${base} brauchen jeweils eine eigene ${d}, jede in einer anderen der ${cover}. Damit ist die ${d} in den ${cover} vergeben.`,
  "coach.xy.cell": ({ letter, cell, digits }) => `${letter} = ${cell} (${digits})`,
  "coach.xy.look": ({ A, B, C }) => `Drei Felder mit je zwei Kandidaten: ${A}, ${B}, ${C}. B und C teilen sich jeweils eine Reihe, Spalte oder einen Block mit A.`,
  "coach.xy.cases": ({ x, y, z }) => `Ist A die ${x}, muss B die ${z} sein. Ist A die ${y}, muss C die ${z} sein. So oder so ist B oder C die ${z}.`,
  "coach.xy.result": ({ z }) => `Ein Feld, das sich mit B und mit C eine Reihe, Spalte oder einen Block teilt, kann also nie die ${z} sein.`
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
