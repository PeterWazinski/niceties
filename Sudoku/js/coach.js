// Coach engine (PRD 3.4.1), pure: from a board it builds the chain of steps up to
// the next placement (easiest technique first), drops the steps that the placement
// does not need, collects for every step the proof (proof.js) and turns the chain
// into pages: text and board marks (texts in i18n.js).
import { ROW, COL, BOX, UNITS } from "./grid.js";
import { candidates, nextStep, applyStep, validStep, techniqueLevel } from "./techniques.js";
import { ruleOut, whyOnly, removedBy, removalKey } from "./proof.js";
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

// The candidates a chain starts from: what the board allows, without the removals the
// user has made in their notes and the techniques can prove (notes.js).
function startingCandidates(grid, verified) {
  const cand = candidates(grid);
  for (const { cell, digit } of verified) cand[cell] &= ~bit(digit);
  return cand;
}

// Replays elimination steps from the board; returns the final single for the
// placement, or null if a step no longer holds or the placement is not forced.
function replay(grid, eliminations, placement, verified) {
  const cand = startingCandidates(grid, verified);
  for (const step of eliminations) {
    if (!validStep(grid, cand, step)) return null;
    applyStep(grid, cand, step);
  }
  return singleFor(grid, cand, placement.cell, placement.digit);
}

// Drops elimination steps the placement does not need (last first, greedy).
function prune(grid, eliminations, placement, verified) {
  let kept = eliminations.slice();
  for (let k = kept.length - 1; k >= 0; k--) {
    const without = kept.slice(0, k).concat(kept.slice(k + 1));
    if (replay(grid, without, placement, verified)) kept = without;
  }
  return kept;
}

// Board marks of one page.
const marks = (m) => ({ units: [], keyCells: [], shown: {}, removed: [], key: [], blockers: [], crossed: [], labels: {}, ...m });

const emptiesOf = (grid, unit) => UNITS[unit].filter((i) => !grid[i]);
const blockersIn = (reasons) => [...new Set(reasons.filter((r) => r.type === "digit").map((r) => r.blocker))];

const only = (shown, cells) => Object.fromEntries(cells.map((i) => [i, shown[i]]));
const inCells = (list, cells) => list.filter((x) => cells.includes(x.cell));

// Candidates of `cells` that the digits on the board allow but that were removed earlier.
function goneFrom(grid, base, cells, removals) {
  const open = candidates(grid);
  const entries = cells.flatMap((cell) => digitsOf(open[cell] & ~base.shown[cell]).map((digit) => ({ cell, digit })));
  return removedBy(entries, removals);
}

// pointing (the digit is confined in a box) and claiming (in a line)
function confined(scope, target) {
  return (step, base, grid, removals) => {
    const from = step[scope], into = step[target];
    const empties = emptiesOf(grid, from);
    const others = empties.filter((i) => !step.cells.includes(i));
    const reasons = ruleOut(grid, step.digit, others, removals);
    const pattern = { shown: only(base.shown, step.cells), key: inCells(base.key, step.cells) };
    return {
      proof: { from, into, reasons },
      stages: {
        look: marks({ units: [from], keyCells: empties }),
        why: marks({ units: [from], keyCells: step.cells, blockers: blockersIn(reasons), crossed: others, ...pattern }),
        result: marks(base)
      }
    };
  };
}

function nakedSubset(step, base, grid, removals) {
  const pattern = marks({ units: base.units, keyCells: step.cells, shown: only(base.shown, step.cells), key: inCells(base.key, step.cells) });
  return {
    proof: { holds: step.cells.map((cell) => ({ cell, digits: digitsOf(base.shown[cell]) })), gone: goneFrom(grid, base, step.cells, removals) },
    stages: { look: pattern, why: pattern, result: marks(base) }
  };
}

function hiddenSubset(step, base, grid, removals) {
  const empties = emptiesOf(grid, step.unit);
  const others = empties.filter((i) => !step.cells.includes(i));
  const reasons = step.digits.flatMap((d) => ruleOut(grid, d, others, removals));
  const pattern = { shown: only(base.shown, step.cells), key: inCells(base.key, step.cells) };
  return {
    proof: { others, reasons },
    stages: {
      look: marks({ units: base.units, keyCells: empties }),
      why: marks({ units: base.units, keyCells: step.cells, blockers: blockersIn(reasons), crossed: others, ...pattern }),
      result: marks(base)
    }
  };
}

function fish(step, base, grid, removals) {
  const others = step.base.flatMap((u) => emptiesOf(grid, u)).filter((i) => !step.cells.includes(i));
  const reasons = ruleOut(grid, step.digit, others, removals);
  const lines = step.base.map((u) => ({ unit: u, cells: step.cells.filter((i) => UNITS[u].includes(i)) }));
  const pattern = { shown: only(base.shown, step.cells), key: inCells(base.key, step.cells) };
  return {
    proof: { others, reasons, lines },
    stages: {
      look: marks({ units: step.base }),
      why: marks({ units: step.base, keyCells: step.cells, blockers: blockersIn(reasons), crossed: others, ...pattern }),
      result: marks(base)
    }
  };
}

// The XY-Wing's cells are labelled A (pivot), B and C (pincers).
function xyWing(step, base, grid, removals) {
  const cells = [step.pivot, ...step.pincers];
  const labels = { [step.pivot]: "A", [step.pincers[0]]: "B", [step.pincers[1]]: "C" };
  const pattern = marks({ keyCells: cells, shown: only(base.shown, cells), key: inCells(base.key, cells), labels });
  return {
    proof: { digits: cells.map((i) => digitsOf(base.shown[i])), gone: goneFrom(grid, base, cells, removals) },
    stages: { look: pattern, why: pattern, result: marks({ ...base, labels }) }
  };
}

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
  },
  pointing: confined("box", "line"),
  claiming: confined("line", "box"),
  nakedPair: nakedSubset,
  nakedTriple: nakedSubset,
  hiddenPair: hiddenSubset,
  hiddenTriple: hiddenSubset,
  xWing: fish,
  swordfish: fish,
  xyWing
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
  return { ...step, level: techniqueLevel(step.technique), ...base, ...STAGES[step.technique](step, base, grid, removals) };
}

// grid = givens + correct digits (0 = empty; wrong digits must be left out).
// verified = [{ cell, digit, technique }]: removals taken over from the user's notes.
// Returns { steps, placement }: steps ends with the placing single; placement is
// { cell, digit } or null when no technique of the catalogue makes progress.
export function coachChain(grid, { prune: doPrune = true, verified = [] } = {}) {
  const g = grid.slice();
  const cand = startingCandidates(g, verified);
  const raw = [];
  let placement = null;
  for (let n = 0; n < COACH_MAX_STEPS; n++) {
    const step = nextStep(g, cand);
    if (!step) break;
    if (!step.eliminations) { placement = { cell: step.cell, digit: step.digit }; raw.push(step); break; }
    raw.push(step);
    applyStep(g, cand, step);
  }
  // should the notes ever lead into a dead end, coach without them
  if (!placement) return verified.length ? coachChain(grid, { prune: doPrune }) : { steps: [], placement: null };
  let eliminations = raw.slice(0, -1);
  let final = raw[raw.length - 1];
  if (doPrune && eliminations.length) {
    eliminations = prune(grid, eliminations, placement, verified);
    final = replay(grid.slice(), eliminations, placement, verified);
  }
  // decorate in the replayed states
  const rg = grid.slice();
  const rc = startingCandidates(rg, verified);
  const removals = new Map(verified.map((v) => [removalKey(v.cell, v.digit), { type: "notes", technique: v.technique }]));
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
  const either = (items) => tr("coach.either", { items: items.map(String) });
  const cells = (is) => list(is.map(name));
  // "2 and 8 from row 6, column 3; 8 from r6c7"
  const removals = (removed) => [...new Set(removed.map((e) => e.cell))]
    .map((i) => tr("coach.from", { digits: list(removed.filter((e) => e.cell === i).map((e) => e.digit)), cell: name(i) }))
    .join("; ");
  const targets = (removed) => cells([...new Set(removed.map((e) => e.cell))]);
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
  return { tr, list, either, unit, cells, removals, targets, name, sentences, reason };
}

function confinedTexts(step, p) {
  const { from, into, reasons } = step.proof;
  const d = step.digit;
  const look = [p.tr("coach.lc.look", { unit: p.unit(from), d })];
  const why = [...reasons.map(p.reason), p.tr("coach.lc.so", { unit: p.unit(from), d, cells: p.either(step.cells.map(p.name)), into: p.unit(into) })];
  return { look, why, result: [p.tr("coach.lc.result", { into: p.unit(into), unit: p.unit(from), d, cells: p.targets(step.removed) })] };
}

function nakedSubsetTexts(step, p) {
  const { holds, gone } = step.proof;
  const unit = p.unit(step.unit), n = step.cells.length;
  const look = [p.tr("coach.sub.look", { unit, cells: p.cells(step.cells) })];
  const why = [...holds.map((h) => p.tr("coach.sub.holds", { cell: p.name(h.cell), digits: p.list(h.digits) })),
    ...gone.map(p.reason), p.tr("coach.sub.so", { n, digits: p.list(step.digits) })];
  return { look, why, result: [p.tr("coach.sub.result", { unit, digits: p.either(step.digits) }), p.tr("coach.remove", { items: p.removals(step.removed) })] };
}

function hiddenSubsetTexts(step, p) {
  const unit = p.unit(step.unit), digits = p.list(step.digits), n = step.cells.length;
  const look = [p.tr("coach.hid.look", { unit, digits })];
  const why = step.proof.reasons.map(p.reason);
  why.push(p.tr("coach.hid.so", { digits, cells: p.cells(step.cells) }));
  return { look, why, result: [p.tr("coach.hid.result", { n, digits }), p.tr("coach.removeOther", { items: p.removals(step.removed) })] };
}

function fishTexts(step, p) {
  const base = p.tr("coach.lines", { units: step.base }), cover = p.tr("coach.lines", { units: step.cover }), d = step.digit;
  const look = [p.tr("coach.fish.look", { base, d })];
  const why = [...step.proof.reasons.map(p.reason),
    ...step.proof.lines.map((l) => p.tr("coach.fish.line", { unit: p.unit(l.unit), d, cells: p.either(l.cells.map(p.name)) }))];
  return { look, why, result: [p.tr("coach.fish.result", { base, cover, d }), p.tr("coach.removeDigit", { d, cells: p.targets(step.removed) })] };
}

function xyWingTexts(step, p) {
  const cells = [step.pivot, ...step.pincers], z = step.digit;
  const [A, B, C] = cells.map((cell, k) => p.tr("coach.xy.cell", { letter: "ABC"[k], cell: p.name(cell), digits: p.either(step.proof.digits[k]) }));
  const [x, y] = [1, 2].map((k) => step.proof.digits[k].find((v) => v !== z));
  const look = [p.tr("coach.xy.look", { A, B, C })];
  const why = [...step.proof.gone.map(p.reason), p.tr("coach.xy.cases", { x, y, z })];
  return { look, why, result: [p.tr("coach.xy.result", { z }), p.tr("coach.removeDigit", { d: z, cells: p.targets(step.removed) })] };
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
  },
  pointing: confinedTexts,
  claiming: confinedTexts,
  nakedPair: nakedSubsetTexts,
  nakedTriple: nakedSubsetTexts,
  hiddenPair: hiddenSubsetTexts,
  hiddenTriple: hiddenSubsetTexts,
  xWing: fishTexts,
  swordfish: fishTexts,
  xyWing: xyWingTexts
};

// { title, level, parts: { look, why, result } } for a decorated step; `name` is the
// session's cellNamer (the order of the sentences decides long vs. short cell names).
export function explain(step, name = cellNamer(), { lang = DEFAULT_LANG } = {}) {
  const p = phrases(name, lang);
  const title = p.tr("tech." + step.technique);
  const level = p.tr("level." + (step.level || techniqueLevel(step.technique)));
  const parts = {};
  for (const [part, list] of Object.entries(TEXTS[step.technique](step, p))) parts[part] = p.sentences(list);
  return { title, level, parts };
}

// Candidates shown on a page that the user's notes of that cell do not hold:
// { cell: mask } (only noted cells).
function missingFrom(shown, notes) {
  const missing = {};
  for (const [i, mask] of Object.entries(shown)) if (notes[i] && (mask & ~notes[i])) missing[i] = mask & ~notes[i];
  return missing;
}

// The page "Check your notes" for the mistakes of notes.js: the faulty cells, their
// impossible digits struck through, the digits that block them ringed. It never
// names a missing correct digit.
export function checkPage(errors, { lang = DEFAULT_LANG, notes }) {
  const tr = (key, values) => t(lang, key, values);
  const name = cellNamer(lang);
  const sentences = [];
  const shown = {}, removed = [], blockers = new Set();
  for (const { cell, impossible, missing } of errors) {
    for (const { digit, blocker } of impossible) {
      sentences.push(tr("coach.check.impossible", { cell: name(cell), d: digit, from: name(blocker) }));
      shown[cell] = notes[cell];
      removed.push({ cell, digit });
      blockers.add(blocker);
    }
    if (missing) sentences.push(tr("coach.check.missing", { cell: name(cell) }));
  }
  return {
    kind: "check", step: 0, steps: 0, part: null, title: tr("coach.check.title"), level: "", partName: "",
    text: sentences.map(cap).join(" "), note: "", counter: "",
    marks: marks({ keyCells: errors.map((e) => e.cell), shown, removed, blockers: [...blockers], asNotes: true }),
    last: false, skip: true, button: "fixNotes"
  };
}

// The pages of a chain, in the order shown. Each page: { step, steps, part, title,
// level, partName, text, note, counter, marks, last }; marks.missing (and a sentence)
// name shown candidates that the user's `notes` lack. A chain without steps gives
// one page "no technique applies".
export function coachPages(chain, { lang = DEFAULT_LANG, notes = [] } = {}) {
  const tr = (key, values) => t(lang, key, values);
  const count = chain.steps.length;
  if (!count) {
    return [{ step: 0, steps: 0, part: null, title: tr("coach"), level: "", partName: "", text: tr("coach.none"), note: "", counter: "", marks: null, last: true, button: "fill" }];
  }
  const name = cellNamer(lang);
  const pages = [];
  chain.steps.forEach((step, k) => {
    const { title, level, parts } = explain(step, name, { lang });
    for (const part of Object.keys(parts)) {
      const missing = missingFrom(step.stages[part].shown, notes);
      const items = Object.entries(missing).map(([i, mask]) => tr("coach.in", { digits: tr("coach.list", { items: digitsOf(mask).map(String) }), cell: name(Number(i)) }));
      pages.push({
        step: k, steps: count, part, title, level,
        partName: tr("coach.part." + part),
        text: items.length ? `${parts[part]} ${tr("coach.notNoted", { items: items.join("; ") })}` : parts[part],
        note: step.eliminations ? tr("coach.prep") : "",
        counter: count > 1 ? tr("coach.step", { k: k + 1, n: count }) : "",
        marks: { ...step.stages[part], missing },
        last: false,
        button: "next"
      });
    }
  });
  Object.assign(pages[pages.length - 1], { last: true, button: "fill" });
  return pages;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function digitsOf(m) { const r = []; for (let v = 1; v <= 9; v++) if (m & bit(v)) r.push(v); return r; }
