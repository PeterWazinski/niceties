// Coach engine (PRD 3.4.1), pure: from a board it builds the chain of steps up to
// the next placement (easiest technique first), drops the steps that the placement
// does not need, collects for every step the proof (proof.js) and turns the chain
// into pages: text and board marks (texts in i18n.js).
import { ROW, COL, BOX, UNITS } from "./grid.js";
import { candidates, nextStep, applyStep, validStep, techniqueLevel } from "./techniques.js";
import { ruleOut, whyOnly, removalKey } from "./proof.js";
import { COACH_MAX_STEPS } from "./config.js";
import { t, DEFAULT_LANG } from "./i18n.js";

const bit = (d) => 1 << (d - 1);

// Technique names (English; per language in i18n.js).
export const TECHNIQUE_TITLES = Object.fromEntries(
  ["nakedSingle", "hiddenSingle", "pointing", "claiming", "nakedPair", "hiddenPair", "nakedTriple", "hiddenTriple", "xWing", "xyWing", "swordfish"]
    .map((k) => [k, t(DEFAULT_LANG, "tech." + k)])
);

// ---- chain ----------------------------------------------------------------------

// The naked or hidden single that places `digit` into `cell` in this state, or null.
function singleFor(grid, cand, cell, digit) {
  if (grid[cell] || !(cand[cell] & bit(digit))) return null;
  if (cand[cell] === bit(digit)) return { technique: "nakedSingle", cell, digit };
  for (const u of [ROW[cell], 9 + COL[cell], 18 + BOX[cell]]) {
    if (UNITS[u].every((i) => i === cell || !(cand[i] & bit(digit)))) return { technique: "hiddenSingle", cell, digit, unit: u };
  }
  return null;
}

// Replays elimination steps from the board; returns the final single for the
// placement, or null if a step no longer holds or the placement is not forced.
function replay(grid, eliminations, placement) {
  const cand = candidates(grid);
  for (const step of eliminations) {
    if (!validStep(grid, cand, step)) return null;
    applyStep(grid, cand, step);
  }
  return singleFor(grid, cand, placement.cell, placement.digit);
}

// Drops elimination steps the placement does not need (last first, greedy).
function prune(grid, eliminations, placement) {
  let kept = eliminations.slice();
  for (let k = kept.length - 1; k >= 0; k--) {
    const without = kept.slice(0, k).concat(kept.slice(k + 1));
    if (replay(grid, without, placement)) kept = without;
  }
  return kept;
}

// Board marks of one page.
const marks = (m) => ({ units: [], keyCells: [], shown: {}, removed: [], key: [], blockers: [], crossed: [], labels: {}, ...m });

const emptiesOf = (grid, unit) => UNITS[unit].filter((i) => !grid[i]);
const blockersIn = (reasons) => [...new Set(reasons.filter((r) => r.type === "digit").map((r) => r.blocker))];

// Proof and page marks per technique; `base` are the marks of the finished step.
// Returns { proof, stages: { look, why, result } }.
const STAGES = {
  nakedSingle(step, base, grid, removals) {
    const proof = whyOnly(grid, step.cell, step.digit, removals);
    const blockers = [...proof.row, ...proof.column, ...proof.box].map((e) => e.blocker);
    const frame = { units: base.units, keyCells: [step.cell] };
    return { proof, stages: { look: marks(frame), why: marks({ ...frame, blockers }), result: marks({ ...base, blockers }) } };
  },
  hiddenSingle(step, base, grid, removals) {
    const empties = emptiesOf(grid, step.unit);
    const others = empties.filter((i) => i !== step.cell);
    const reasons = ruleOut(grid, step.digit, others, removals);
    const found = { units: base.units, keyCells: [step.cell], blockers: blockersIn(reasons), crossed: others };
    return {
      proof: { empties, reasons },
      stages: { look: marks({ units: base.units, keyCells: empties }), why: marks(found), result: marks({ ...base, ...found }) }
    };
  }
};

// Cells a step is about and what to show in them, taken in the state before the step.
// removals: how candidates that are gone in this state were removed (proof.js).
export function decorate(step, grid, cand, removals = new Map()) {
  const placing = !step.eliminations;
  const keyCells = placing ? [step.cell] : step.cells;
  const removed = placing ? [] : step.eliminations.filter((e) => cand[e.cell] & bit(e.digit));
  const cells = [...new Set([...keyCells, ...removed.map((e) => e.cell)])];
  const shown = {};
  for (const i of cells) shown[i] = cand[i];
  let keyDigits;
  if (placing) keyDigits = () => [step.digit];
  else if (step.digits) keyDigits = (i) => step.digits.filter((d) => cand[i] & bit(d));
  else if (step.technique === "xyWing") keyDigits = (i) => digitsOf(cand[i]);
  else keyDigits = () => [step.digit];
  const key = keyCells.flatMap((i) => keyDigits(i).map((digit) => ({ cell: i, digit })));
  let units = [];
  if (step.technique === "nakedSingle") units = [ROW[step.cell], 9 + COL[step.cell], 18 + BOX[step.cell]];
  else if (step.technique === "hiddenSingle" || step.digits) units = [step.unit];
  else if (step.technique === "pointing" || step.technique === "claiming") units = [step.box, step.line];
  else if (step.base) units = [...step.base, ...step.cover];
  const base = {
    units,
    keyCells,
    shown,     // { cell: candidate mask } for the involved cells only
    removed,   // candidates this step takes away
    key        // deciding candidates
  };
  const make = STAGES[step.technique];
  const built = make ? make(step, base, grid, removals) : { proof: null, stages: { result: marks(base) } };
  return { ...step, level: techniqueLevel(step.technique), ...base, ...built };
}

// grid = givens + correct digits (0 = empty; wrong digits must be left out).
// Returns { steps, placement }: steps ends with the placing single; placement is
// { cell, digit } or null when no technique of the catalogue makes progress.
export function coachChain(grid, { prune: doPrune = true } = {}) {
  const g = grid.slice();
  const cand = candidates(g);
  const raw = [];
  let placement = null;
  for (let n = 0; n < COACH_MAX_STEPS; n++) {
    const step = nextStep(g, cand);
    if (!step) break;
    if (!step.eliminations) { placement = { cell: step.cell, digit: step.digit }; raw.push(step); break; }
    raw.push(step);
    applyStep(g, cand, step);
  }
  if (!placement) return { steps: [], placement: null };
  let eliminations = raw.slice(0, -1);
  let final = raw[raw.length - 1];
  if (doPrune && eliminations.length) {
    eliminations = prune(grid, eliminations, placement);
    final = replay(grid.slice(), eliminations, placement);
  }
  // decorate in the replayed states
  const rg = grid.slice();
  const rc = candidates(rg);
  const removals = new Map();
  const steps = [];
  for (const step of eliminations) {
    const done = decorate(step, rg, rc, removals);
    steps.push(done);
    for (const e of done.removed) removals.set(removalKey(e.cell, e.digit), { type: "step", step: steps.length });
    applyStep(rg, rc, step);
  }
  steps.push(decorate(final, rg, rc, removals));
  return { steps, placement };
}

// ---- texts ----------------------------------------------------------------------
// The words come from i18n.js (PRD 3.8); this part only decides what is named, in
// which order (the order decides long vs. short cell names).

// Names cells for one coaching session: first mention "row 4, column 6", then "r4c6"
// (German: "Reihe 4, Spalte 6", then "r4s6").
export function cellNamer(lang = DEFAULT_LANG) {
  const seen = new Set();
  return (i) => {
    const r = ROW[i] + 1, c = COL[i] + 1;
    if (seen.has(i)) return t(lang, "coach.cellShort", { r, c });
    seen.add(i);
    return t(lang, "coach.cellLong", { r, c });
  };
}

// The shared phrases of one session in one language.
function phrases(name, lang) {
  const tr = (key, values) => t(lang, key, values);
  const list = (items) => tr("coach.list", { items: items.map(String) });
  const unit = (u) => tr("coach.unit", { u });
  const cells = (is) => list(is.map(name));
  const sentences = (parts) => parts.filter(Boolean).map(cap).join(" ");
  // one reason of a proof
  const reason = (r) => {
    if (r.type === "digit") {
      const from = name(r.blocker);
      return tr("coach.r.digit", { d: r.digit, from, cells: cells(r.cells) });
    }
    if (r.type === "step") return tr("coach.r.step", { k: r.step, d: r.digit, cells: cells(r.cells) });
    return tr("coach.r.notes", { d: r.digit, cells: cells(r.cells), tech: tr("tech." + r.technique) });
  };
  return { tr, list, unit, cells, name, sentences, reason };
}

// The texts of the three parts per technique; each part is a list of sentences.
const TEXTS = {
  nakedSingle(step, p) {
    const d = step.digit, proof = step.proof;
    const group = (key, entries) => entries.length ? p.tr(key, { digits: p.list(entries.map((e) => e.digit)) }) : "";
    const look = [p.tr("coach.ns.look", { cell: p.name(step.cell) })];
    const why = [group("coach.ns.row", proof.row), group("coach.ns.column", proof.column), group("coach.ns.box", proof.box),
      ...proof.removed.map(p.reason)];
    return { look, why, result: [p.tr("coach.ns.result", { d, cell: p.name(step.cell) })] };
  },
  hiddenSingle(step, p) {
    const d = step.digit, unit = p.unit(step.unit);
    const look = [p.tr("coach.hs.look", { unit, d, n: step.proof.empties.length })];
    const why = step.proof.reasons.map(p.reason);
    return { look, why, result: [p.tr("coach.hs.result", { unit, d, cell: p.name(step.cell) })] };
  }
};

// One sentence per step (techniques without three parts).
function short(step, p) {
  const { tr, unit, list, name } = p;
  const d = step.digit;
  switch (step.technique) {
    case "pointing":
      return tr("coach.t.pointing", { box: unit(step.box), line: unit(step.line), d });
    case "claiming":
      return tr("coach.t.claiming", { line: unit(step.line), box: unit(step.box), d });
    case "nakedPair": case "nakedTriple":
      return tr("coach.t.nakedSubset", {
        cells: list(step.cells.map(name)), digits: list(step.digits), unit: unit(step.unit), triple: step.cells.length > 2
      });
    case "hiddenPair": case "hiddenTriple":
      return tr("coach.t.hiddenSubset", { unit: unit(step.unit), digits: list(step.digits), cells: list(step.cells.map(name)) });
    case "xWing": case "swordfish":
      return tr("coach.t.fish", { base: tr("coach.lines", { units: step.base }), cover: tr("coach.lines", { units: step.cover }), d });
    case "xyWing": {
      const w = step.pivot, [a, b] = step.pincers;
      const [p1, p2] = digitsOf(step.shown[w]);
      const x = digitsOf(step.shown[a]).find((v) => v !== d), y = digitsOf(step.shown[b]).find((v) => v !== d);
      // mention order: pivot, both pincers, both pincers again (short)
      const P = name(w), A = name(a), B = name(b), A2 = name(a), B2 = name(b);
      return tr("coach.t.xyWing", { P, x, y, A, B, A2, B2, p1, p2, d });
    }
    default:
      return "";
  }
}

// { title, level, parts } for a decorated step; parts maps "look" / "why" / "result"
// to their text (techniques without three parts have only "result"). `name` is the
// session's cellNamer.
export function explain(step, name = cellNamer(), { lang = DEFAULT_LANG } = {}) {
  const p = phrases(name, lang);
  const title = p.tr("tech." + step.technique);
  const level = p.tr("level." + (step.level || techniqueLevel(step.technique)));
  const make = step.proof && TEXTS[step.technique];
  const parts = {};
  if (make) for (const [part, list] of Object.entries(make(step, p))) parts[part] = p.sentences(list);
  else parts.result = cap(short(step, p));
  return { title, level, parts };
}

// The pages of a chain, in the order shown. Each page: { step, steps, part, title,
// level, partName, text, note, counter, marks, last }. A chain without steps gives
// one page "no technique applies".
export function coachPages(chain, { lang = DEFAULT_LANG } = {}) {
  const tr = (key, values) => t(lang, key, values);
  const count = chain.steps.length;
  if (!count) {
    return [{ step: 0, steps: 0, part: null, title: tr("coach"), level: "", partName: "", text: tr("coach.none"), note: "", counter: "", marks: null, last: true }];
  }
  const name = cellNamer(lang);
  const pages = [];
  chain.steps.forEach((step, k) => {
    const { title, level, parts } = explain(step, name, { lang });
    const names = Object.keys(parts);
    for (const part of names) {
      pages.push({
        step: k, steps: count, part, title, level,
        partName: names.length > 1 ? tr("coach.part." + part) : "",
        text: parts[part],
        note: step.eliminations ? tr("coach.prep") : "",
        counter: count > 1 ? tr("coach.step", { k: k + 1, n: count }) : "",
        marks: step.stages[part],
        last: false
      });
    }
  });
  pages[pages.length - 1].last = true;
  return pages;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function digitsOf(m) { const r = []; for (let v = 1; v <= 9; v++) if (m & bit(v)) r.push(v); return r; }
