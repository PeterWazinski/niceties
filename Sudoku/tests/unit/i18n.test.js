import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { t, detectLang, isLang, LANGS, DEFAULT_LANG, keysOf } from "../../js/i18n.js";
import { TECHNIQUES } from "../../js/techniques.js";
import { LEVELS } from "../../js/config.js";
import { SCHEMES } from "../../js/schemes.js";
import { generate } from "../../js/generator.js";
import { createRng } from "../../js/rng.js";
import { coachChain, coachPages, decorate, explain, cellNamer } from "../../js/coach.js";
import { candidates } from "../../js/techniques.js";
import { POSITIONS } from "./coach-positions.js";

const JS = new URL("../../js/", import.meta.url);

test("languages: English and German, English is the default", () => {
  assert.deepEqual(LANGS, ["en", "de"]);
  assert.equal(DEFAULT_LANG, "en");
  assert.ok(isLang("en") && isLang("de"));
  assert.ok(!isLang("fr") && !isLang("") && !isLang(undefined) && !isLang("DE"));
});

test("device language: de, de-DE, de-AT → German; everything else → English", () => {
  for (const l of [["de"], ["de-DE"], ["de-AT", "en"], ["DE-ch"]]) assert.equal(detectLang(l), "de", String(l));
  for (const l of [["en-US"], ["fr-FR", "de-DE"], [], undefined, [""], [null, "en"]]) assert.equal(detectLang(l), "en", String(l));
  assert.equal(detectLang(["", "de-DE"]), "de", "the first non-empty entry decides");
});

test("t: plain strings, values, fallback to English, unknown keys", () => {
  assert.equal(t("en", "newGame"), "New Game");
  assert.equal(t("en", "help", { n: 2, max: 4 }), "Help: 2 of 4 used");
  assert.equal(t("en", "dlg.mistake.title", { n: 1, max: 3 }), "Mistake 1/3");
  assert.equal(t("fr", "newGame"), "New Game", "unknown language → English");
  assert.equal(t("de", "newGame"), "Neues Spiel");
  assert.equal(t("de", "tech.xWing"), "X-Wing", "technique names fall back to English");
  assert.equal(t("en", "no.such.key"), "no.such.key");
});

test("every text key used in js/ exists in the English table", () => {
  const keys = new Set(keysOf("en"));
  const used = new Set();
  for (const f of readdirSync(JS).filter((n) => n.endsWith(".js"))) {
    const src = readFileSync(new URL(f, JS), "utf8");
    for (const m of src.matchAll(/\btr\(\s*"([\w.]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/\bt\(\s*\w+,\s*"([\w.]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/data-t(?:-label)?="([\w.]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/(?:title|text|primary): "([\w.]+)"/g)) used.add(m[1]);
    // ternaries: tr(cond ? "a" : "b")
    for (const m of src.matchAll(/\btr\([^()]*?\?\s*"([\w.]+)"\s*:\s*"([\w.]+)"/g)) { used.add(m[1]); used.add(m[2]); }
  }
  assert.ok(used.size > 30, `found ${used.size} keys`);
  for (const k of used) {
    if (k.endsWith(".")) continue; // prefix of a dynamic key ("tech." + name): next test
    assert.ok(keys.has(k), `missing English text "${k}"`);
  }
});

test("dynamic keys exist: every technique, level and colour scheme has a name", () => {
  const keys = new Set(keysOf("en"));
  for (const tech of TECHNIQUES) assert.ok(keys.has("tech." + tech.name), tech.name);
  for (const l of LEVELS) assert.ok(keys.has("level." + l), l);
  for (const s of SCHEMES) assert.ok(keys.has("scheme." + s.id), s.id);
});

test("no English text is empty", () => {
  for (const k of keysOf("en")) {
    const v = t("en", k, { n: 1, max: 4, r: 1, c: 1, u: 0, units: [0, 1], items: ["a", "b"], digits: "1 2", d: 5, k: 1, where: "x" });
    assert.ok(typeof v === "string" && v.length > 0, k);
  }
});

// ---- German (L2) ------------------------------------------------------------------

const VALUES = { n: 2, max: 4, r: 4, c: 6, u: 22, units: [1, 4], items: ["a", "b", "c"], digits: "1 2", d: 5, k: 1, where: "x",
  cell: "A", unit: "U", box: "B", line: "L", cells: "C", triple: true, base: "Reihen 2 und 5", cover: "Spalten 2 und 9",
  x: 1, y: 2, z: 3, A: "A", B: "B", C: "C", from: "F", tech: "T", into: "I", letter: "A" };

test("German has every English key except the technique names (they stay English, PRD 3.8)", () => {
  const en = keysOf("en"), de = new Set(keysOf("de"));
  for (const k of en) {
    if (k.startsWith("tech.")) assert.ok(!de.has(k), `${k} stays English`);
    else assert.ok(de.has(k), `missing German text "${k}"`);
  }
  for (const k of de) assert.ok(en.includes(k), `German-only key "${k}"`);
});

test("German texts are filled, take the same values as English, and contain no placeholders left over", () => {
  for (const k of keysOf("de")) {
    const v = t("de", k, VALUES);
    assert.ok(typeof v === "string" && v.length > 0, k);
    assert.doesNotMatch(v, /undefined|NaN|\$\{/, k);
    assert.equal(typeof t("en", k, VALUES), "string");
  }
});

test("German UI texts of PRD 3.8", () => {
  assert.equal(t("de", "help", { n: 2, max: 4 }), "Hilfe: 2 von 4 genutzt");
  assert.equal(t("de", "dlg.mistake.title", { n: 1, max: 3 }), "Fehler 1/3");
  assert.equal(t("de", "dlg.confirm.title"), "Spiel beenden?");
  assert.deepEqual(LEVELS.map((l) => t("de", "level." + l)), ["Jüngling", "Padawan", "Jedi"]);
  assert.deepEqual(LEVELS.map((l) => t("en", "level." + l)), ["Youngling", "Padawan", "Jedi"]);
  assert.deepEqual(SCHEMES.map((s) => t("de", "scheme." + s.id)), ["Star Wars", "B/W", "Blau", "Sepia", "Nacht", "Wald", "Regenbogen"]);
  assert.equal(t("de", "cell.pos", { r: 4, c: 6 }), "Reihe 4, Spalte 6");
  assert.equal(t("de", "coach.step", { k: 1, n: 3 }), "Schritt 1 von 3");
  assert.equal(t("de", "lang.code"), "DE");
  assert.equal(t("en", "lang.code"), "EN");
});

const at = (r, c) => r * 9 + c;
const de = (step) => explain(step, cellNamer("de"), { lang: "de" });

test("German Coach: cell names long then short (r4s6), per session", () => {
  const name = cellNamer("de");
  assert.equal(name(at(3, 5)), "Reihe 4, Spalte 6");
  assert.equal(name(at(3, 5)), "r4s6");
  assert.equal(cellNamer("de")(at(3, 5)), "Reihe 4, Spalte 6");
});

test("German Coach: singles in three parts", () => {
  const board = (filled, step) => {
    const grid = new Array(81).fill(0);
    for (const [i, d] of filled) grid[i] = d;
    return decorate(step, grid, candidates(grid));
  };
  const ns = board([[1, 1], [2, 2], [3, 3], [27, 4], [36, 5], [45, 6], [10, 7], [20, 8]], { technique: "nakedSingle", cell: 0, digit: 9 });
  assert.deepEqual(de(ns), {
    title: "Naked Single", level: "Jüngling",
    parts: {
      look: "Schau auf Reihe 1, Spalte 1. Welche Ziffern passen dort noch hinein?",
      why: "Schon in der Reihe: 1, 2 und 3. Schon in der Spalte: 4, 5 und 6. Schon im Block: 7 und 8.",
      result: "Nur die 9 bleibt übrig, also gehört in r1s1 die 9."
    }
  });
  const hs = board([[0, 6], [2, 5], [4, 9], [5, 1], [6, 4], [7, 7], [75, 3], [26, 3]], { technique: "hiddenSingle", cell: 1, digit: 3, unit: 0 });
  assert.deepEqual(de(hs).parts, {
    look: "In Reihe 1 fehlt noch die 3. Dort sind 3 Felder leer. Wo kann die 3 hin?",
    why: "Die 3 in Reihe 3, Spalte 9 schließt Reihe 1, Spalte 9 aus. Die 3 in Reihe 9, Spalte 4 schließt Reihe 1, Spalte 4 aus.",
    result: "In Reihe 1 bleibt nur Reihe 1, Spalte 2, also gehört dort die 3 hin."
  });
});

test("German Coach: pointing and claiming", () => {
  assert.deepEqual(de(POSITIONS.pointing()), { title: "Pointing", level: "Padawan", parts: {
    look: "Schau auf Block 1. Wo kann die 5 darin stehen?",
    why: "Die 5 in Reihe 1, Spalte 9 schließt Reihe 1, Spalte 2 aus. Also steht die 5 in Block 1 in Reihe 1, Spalte 1 oder Reihe 2, Spalte 1, alle in Spalte 1.",
    result: "Egal in welchem Feld: Die 5 für Spalte 1 liegt damit in Block 1. Streiche die 5 in Reihe 5, Spalte 1."
  } });
  assert.match(de(POSITIONS.claiming()).parts.result, /^Egal in welchem Feld: Die 2 für Block 4 liegt damit in Reihe 5\./);
});

test("German Coach: subsets", () => {
  assert.deepEqual(de(POSITIONS.nakedPair()).parts, {
    look: "Schau in Reihe 2 auf Reihe 2, Spalte 3 und Reihe 2, Spalte 7. Welche Ziffern passen dort noch?",
    why: "In r2s3: nur 4 und 8. In r2s7: nur 4 und 8. Zwei Felder teilen sich nur diese zwei Ziffern, 4 und 8. Sie sind dort vergeben, egal welche wohin kommt.",
    result: "Kein anderes Feld in Reihe 2 kann 4 oder 8 sein. Streiche: 4 und 8 in Reihe 2, Spalte 1."
  });
  assert.equal(de(POSITIONS.hiddenPair()).parts.result, "Diese zwei Felder sind mit 3 und 9 belegt. Streiche alle anderen Kandidaten: 1 in r1s5; 2 in r9s5.");
});

test("German Coach: fish and XY-Wing", () => {
  assert.equal(de(POSITIONS.xWing()).parts.result,
    "Die Reihen 2 und 5 brauchen jeweils eine eigene 7, jede in einer anderen der Spalten 2 und 9. Damit ist die 7 in den Spalten 2 und 9 vergeben. Streiche die 7 in Reihe 1, Spalte 2.");
  assert.equal(de(POSITIONS.xyWing()).parts.why, "Ist A die 9, muss B die 6 sein. Ist A die 2, muss C die 6 sein. So oder so ist B oder C die 6.");
});

test("German Coach texts for real chains: no gaps, no English unit words", () => {
  for (const level of ["expert", "master"]) {
    for (let seed = 1; seed <= 8; seed++) {
      const g = generate(level, createRng(seed)).givens.slice();
      for (let k = 0; k < 25 && g.includes(0); k++) {
        const { steps, placement } = coachChain(g);
        for (const { text, level: lv } of coachPages({ steps }, { lang: "de" })) {
          assert.doesNotMatch(text, /undefined|NaN|\brow\b|\bcolumn\b|\bbox\b| and /, text);
          assert.ok(["Jüngling", "Padawan", "Jedi"].includes(lv));
        }
        g[placement.cell] = placement.digit;
      }
    }
  }
});
