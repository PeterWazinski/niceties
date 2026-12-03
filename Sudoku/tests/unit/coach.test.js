import test from "node:test";
import assert from "node:assert/strict";
import { CELLS, PEERS, UNITS } from "../../js/grid.js";
import { ruleOut, removalKey } from "../../js/proof.js";
import { POSITIONS } from "./coach-positions.js";
import { createRng } from "../../js/rng.js";
import { generate } from "../../js/generator.js";
import { candidates, nextStep, applyStep, validStep, techniqueLevel } from "../../js/techniques.js";
import { coachChain, coachPages, decorate, explain, cellNamer, TECHNIQUE_TITLES } from "../../js/coach.js";
import { newGame, enterDigit, coachGrid, coachSteps } from "../../js/game.js";

const bits = (...ds) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
const at = (r, c) => r * 9 + c;

// Plays generated games to the end with the Coach only; calls visit(chain, grid, puzzle) per move.
function playWithCoach(level, seeds, visit) {
  for (const seed of seeds) {
    const puzzle = generate(level, createRng(seed));
    const grid = puzzle.givens.slice();
    while (grid.includes(0)) {
      const chain = coachChain(grid);
      visit(chain, grid, puzzle);
      assert.ok(chain.placement, `seed ${seed}: the Coach must always find a move`);
      grid[chain.placement.cell] = chain.placement.digit;
    }
  }
}

const SEEDS = Array.from({ length: 10 }, (_, k) => 2000 + k);
const used = { beginner: new Set(), expert: new Set(), master: new Set() };
let prunedSomewhere = false;

for (const level of ["beginner", "expert", "master"]) {
  test(`${level}: the Coach solves generated games correctly, chain by chain`, () => {
    playWithCoach(level, SEEDS, ({ steps, placement }, grid, puzzle) => {
      // placement = the solution, and the last step places it
      assert.equal(placement.digit, puzzle.solution[placement.cell]);
      const last = steps[steps.length - 1];
      assert.ok(!last.eliminations && last.cell === placement.cell && last.digit === placement.digit);
      // no step removes the solution digit; every step holds when replayed in order
      const g = grid.slice(), cand = candidates(g);
      for (const step of steps) {
        for (const e of step.removed) assert.notEqual(e.digit, puzzle.solution[e.cell], "removed the solution digit");
        assert.ok(validStep(g, cand, step), `${step.technique} must hold in the replayed state`);
        if (step.eliminations) applyStep(g, cand, step);
        used[level].add(step.technique);
      }
      // the unpruned chain starts with the easiest available step
      const raw = coachChain(grid, { prune: false });
      assert.equal(raw.steps[0].technique, nextStep(grid, candidates(grid)).technique);
      // pruning never makes a chain longer
      assert.ok(raw.steps.length >= steps.length);
      if (raw.steps.length > steps.length) prunedSomewhere = true;
    });
  });
}

test("the batches use techniques of their level, and pruning happens", () => {
  assert.ok([...used.beginner].every((t) => techniqueLevel(t) === "beginner"));
  assert.ok([...used.expert].some((t) => techniqueLevel(t) === "expert"), "expert games need expert techniques");
  assert.ok([...used.master].some((t) => techniqueLevel(t) === "master"), "master games need master techniques");
  assert.ok(prunedSomewhere, "some chain had an unneeded elimination step");
});

test("easiest wins: when a single exists, the chain is just that single", () => {
  const grid = generate("beginner", createRng(7)).givens.slice();
  const first = nextStep(grid, candidates(grid));
  assert.ok(!first.eliminations, "a fresh beginner puzzle starts with a single");
  const { steps, placement } = coachChain(grid);
  assert.equal(steps.length, 1);
  assert.deepEqual(placement, { cell: first.cell, digit: first.digit });
  assert.equal(steps[0].technique, first.technique);
});

test("no technique applies → no placement", () => {
  assert.deepEqual(coachChain(new Array(CELLS).fill(0)), { steps: [], placement: null });
});

test("decorated steps: candidates only in the involved cells, removed ones among them", () => {
  let checked = 0;
  playWithCoach("master", [2100, 2101, 2102], ({ steps }) => {
    for (const s of steps) {
      const involved = new Set([...s.keyCells, ...s.removed.map((e) => e.cell)]);
      assert.deepEqual(Object.keys(s.shown).map(Number).sort((a, b) => a - b), [...involved].sort((a, b) => a - b));
      for (const e of s.removed) assert.ok(s.shown[e.cell] & bits(e.digit), "a removed candidate is shown before removal");
      for (const k of s.key) assert.ok(s.shown[k.cell] & bits(k.digit), "a key candidate is shown");
      if (s.eliminations) assert.ok(s.removed.length > 0);
      assert.ok(s.units.every((u) => u >= 0 && u < 27));
      checked++;
    }
  });
  assert.ok(checked > 0);
});

test("cell names: long on first mention, short afterwards, per session", () => {
  const name = cellNamer();
  assert.equal(name(at(3, 5)), "row 4, column 6");
  assert.equal(name(at(3, 5)), "r4c6");
  assert.equal(name(at(0, 0)), "row 1, column 1");
  assert.equal(cellNamer()(at(3, 5)), "row 4, column 6", "a new session starts over");
});

// ---- texts for hand-made steps -------------------------------------------------

// A board with the given digits, and the decorated single on it.
function decorated(filled, step) {
  const grid = new Array(CELLS).fill(0);
  for (const [i, d] of filled) grid[i] = d;
  return decorate(step, grid, candidates(grid));
}
const NAKED = () => decorated(
  [[at(0, 1), 1], [at(0, 2), 2], [at(0, 3), 3], [at(3, 0), 4], [at(4, 0), 5], [at(5, 0), 6], [at(1, 1), 7], [at(2, 2), 8]],
  { technique: "nakedSingle", cell: at(0, 0), digit: 9 });
// row 1 is 6 . 5 . 9 1 4 7 . ; a 3 in column 4 and one in column 9
const HIDDEN = () => decorated(
  [[0, 6], [2, 5], [4, 9], [5, 1], [6, 4], [7, 7], [at(8, 3), 3], [at(2, 8), 3]],
  { technique: "hiddenSingle", cell: at(0, 1), digit: 3, unit: 0 });

test("naked single: three parts with every blocking digit", () => {
  const step = NAKED();
  assert.deepEqual(explain(step), {
    title: "Naked Single", level: "Youngling",
    parts: {
      look: "Look at row 1, column 1. Which digits can still go there?",
      why: "Already in its row: 1, 2 and 3. Already in its column: 4, 5 and 6. Already in its box: 7 and 8.",
      result: "Only 9 is left, so r1c1 is 9."
    }
  });
  assert.deepEqual(step.stages.why.blockers.sort((a, b) => a - b), [1, 2, 3, 10, 20, 27, 36, 45]);
  assert.deepEqual(step.stages.look.shown, {}, "the first page does not give the answer away");
  assert.deepEqual(step.stages.result.shown, { 0: bits(9) });
});

test("hidden single: three parts, the other empty cells are ruled out with a reason", () => {
  const step = HIDDEN();
  assert.deepEqual(explain(step), {
    title: "Hidden Single", level: "Youngling",
    parts: {
      look: "Row 1 still needs a 3. It has 3 empty cells. Where can the 3 go?",
      why: "The 3 in row 3, column 9 rules out row 1, column 9. The 3 in row 9, column 4 rules out row 1, column 4.",
      result: "Only row 1, column 2 is left in row 1, so it is 3."
    }
  });
  assert.deepEqual(step.stages.look.keyCells, [1, 3, 8]);
  assert.deepEqual(step.stages.why.crossed, [3, 8]);
  assert.deepEqual(step.stages.why.blockers.sort((a, b) => a - b), [at(2, 8), at(8, 3)]);
});

test("reasons: few blocking digits explain many cells; removals are named by their source", () => {
  const grid = new Array(CELLS).fill(0);
  grid[at(1, 0)] = 5; // box 1: rules out the whole of its row and box
  const reasons = ruleOut(grid, 5, [at(1, 4), at(1, 8), at(0, 1)]);
  assert.deepEqual(reasons, [{ type: "digit", digit: 5, blocker: at(1, 0), cells: [at(1, 4), at(1, 8), at(0, 1)] }]);
  const removals = new Map([[removalKey(40, 2), { type: "step", step: 1 }], [removalKey(41, 2), { type: "notes", technique: "pointing" }]]);
  assert.deepEqual(ruleOut(new Array(CELLS).fill(0), 2, [40, 41], removals), [
    { type: "step", step: 1, digit: 2, cells: [40] },
    { type: "notes", technique: "pointing", digit: 2, cells: [41] }
  ]);
});

test("pages: one per part, Fill only on the last; counter and note only for chains", () => {
  const pages = coachPages({ steps: [HIDDEN()], placement: { cell: 1, digit: 3 } });
  assert.deepEqual(pages.map((p) => [p.part, p.partName, p.last]), [["look", "Look", false], ["why", "Why", false], ["result", "Result", true]]);
  assert.ok(pages.every((p) => p.counter === "" && p.note === "" && p.level === "Youngling"));
  const none = coachPages({ steps: [], placement: null });
  assert.equal(none.length, 1);
  assert.equal(none[0].text, "No technique from the list applies here.");
  assert.equal(none[0].last, true);
});

// every ruled-out cell and every missing digit of a single has a true reason
function checkProof(step, k, steps, grid) {
  const { technique, digit, cell, proof } = step;
  const holds = (r) => {
    for (const i of r.cells) {
      if (r.type === "digit") assert.ok(grid[r.blocker] === r.digit && PEERS[i].includes(r.blocker), "a blocking digit really blocks");
      else {
        assert.ok(r.type === "step" && r.step <= k, "an earlier step");
        assert.ok(steps[r.step - 1].removed.some((e) => e.cell === i && e.digit === r.digit), "that step removed it");
      }
    }
  };
  const emptiesOf = (u) => UNITS[u].filter((i) => !grid[i]);
  // for each digit, the reasons name every one of `cells` exactly once
  const covers = (reasons, d, cells) => assert.deepEqual(
    reasons.filter((r) => r.digit === d).flatMap((r) => r.cells).sort((a, b) => a - b), [...cells].sort((a, b) => a - b), "every ruled-out cell once");
  if (technique === "pointing" || technique === "claiming") {
    proof.reasons.forEach(holds);
    covers(proof.reasons, digit, emptiesOf(proof.from).filter((i) => !step.cells.includes(i)));
  } else if (technique === "hiddenPair" || technique === "hiddenTriple") {
    proof.reasons.forEach(holds);
    for (const d of step.digits) covers(proof.reasons, d, proof.others);
  } else if (technique === "xWing" || technique === "swordfish") {
    proof.reasons.forEach(holds);
    covers(proof.reasons, digit, proof.others);
    assert.deepEqual(proof.lines.flatMap((l) => l.cells).sort((a, b) => a - b), [...step.cells].sort((a, b) => a - b));
  } else if (technique === "nakedPair" || technique === "nakedTriple" || technique === "xyWing") {
    proof.gone.forEach(holds);
  } else if (technique === "hiddenSingle") {
    proof.reasons.forEach(holds);
    const out = proof.reasons.flatMap((r) => r.cells).sort((a, b) => a - b);
    assert.deepEqual(out, UNITS[step.unit].filter((i) => !grid[i] && i !== cell), "every other empty cell once");
  } else if (technique === "nakedSingle") {
    const direct = [...proof.row, ...proof.column, ...proof.box];
    for (const e of direct) assert.ok(grid[e.blocker] === e.digit && PEERS[cell].includes(e.blocker));
    proof.removed.forEach(holds);
    const covered = [...direct.map((e) => e.digit), ...proof.removed.map((r) => r.digit)].sort((a, b) => a - b);
    assert.deepEqual(covered, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== digit), "all eight other digits");
  }
}

test("batch: every step has three pages and a complete, true proof", () => {
  const seen = new Set();
  for (const level of ["beginner", "expert", "master"]) {
    playWithCoach(level, Array.from({ length: 20 }, (_, k) => 2000 + k), ({ steps }, grid) => {
      steps.forEach((s, k) => { checkProof(s, k, steps, grid); seen.add(s.technique); });
      const pages = coachPages({ steps });
      assert.equal(pages.length, 3 * steps.length);
      for (const p of pages) {
        assert.doesNotMatch(p.text, /undefined|NaN|\[object|  /, p.text);
        assert.ok(p.text.length > 10, p.text);
      }
    });
  }
  assert.ok(seen.size >= 8, [...seen].join(" "));
});

const partsOf = (name) => explain(POSITIONS[name]()).parts;

test("texts: pointing and claiming", () => {
  assert.deepEqual(partsOf("pointing"), {
    look: "Look at box 1. Where can the 5 go in it?",
    why: "The 5 in row 1, column 9 rules out row 1, column 2. So in box 1 the 5 is in row 1, column 1 or row 2, column 1, all in column 1.",
    result: "Whichever it is, column 1 gets its 5 inside box 1. So remove the 5 from row 5, column 1."
  });
  assert.deepEqual(partsOf("claiming"), {
    look: "Look at row 5. Where can the 2 go in it?",
    why: "The 2 in row 1, column 9 rules out row 5, column 9. So in row 5 the 2 is in row 5, column 1 or row 5, column 2, all in box 4.",
    result: "Whichever it is, box 4 gets its 2 inside row 5. So remove the 2 from row 4, column 1."
  });
  assert.equal(explain(POSITIONS.pointing()).level, "Padawan");
});

test("texts: subsets", () => {
  assert.deepEqual(partsOf("nakedPair"), {
    look: "In row 2, look at row 2, column 3 and row 2, column 7. Which digits can they still hold?",
    why: "In r2c3: only 4 and 8. In r2c7: only 4 and 8. Two cells share just these two digits, 4 and 8, so they are used up there, whichever goes where.",
    result: "No other cell of row 2 can be 4 or 8. Remove: 4 and 8 from row 2, column 1."
  });
  assert.deepEqual(partsOf("hiddenPair"), {
    look: "In column 5, where can 3 and 9 go?",
    why: "The 3 in row 5, column 1 rules out row 5, column 5. The 9 in row 5, column 2 rules out r5c5. So 3 and 9 must go into row 1, column 5 and row 9, column 5.",
    result: "These two cells are taken by 3 and 9. Remove all other candidates: 1 from r1c5; 2 from r9c5."
  });
});

test("texts: fish", () => {
  assert.deepEqual(explain(POSITIONS.xWing()), {
    title: "X-Wing", level: "Jedi",
    parts: {
      look: "Look at the 7 in rows 2 and 5. Where can it go in each of them?",
      why: "In row 2 the 7 is in row 2, column 2 or row 2, column 9. In row 5 the 7 is in row 5, column 2 or row 5, column 9.",
      result: "Rows 2 and 5 each need their own 7, in different ones of columns 2 and 9. So together they use up the 7 of columns 2 and 9. Remove the 7 from row 1, column 2."
    }
  });
});

test("texts: XY-Wing labels the three cells and walks through both cases", () => {
  const step = POSITIONS.xyWing();
  assert.deepEqual(explain(step).parts, {
    look: "Look at three cells with two candidates each: A = row 3, column 3 (2 or 9), B = row 3, column 6 (6 or 9), C = row 6, column 3 (2 or 6). B and C each share a row, column or box with A.",
    why: "If A is 9, B must be 6. If A is 2, C must be 6. Either way, B or C is 6.",
    result: "A cell that shares a row, column or box with both B and C can therefore never be 6. Remove the 6 from row 6, column 6."
  });
  assert.deepEqual(step.stages.look.labels, { 20: "A", 23: "B", 47: "C" });
  assert.deepEqual(step.stages.look.removed, []);
  assert.deepEqual(step.stages.result.removed, [{ cell: 50, digit: 6 }]);
});

test("every technique has a title", () => {
  for (const t of ["nakedSingle", "hiddenSingle", "pointing", "claiming", "nakedPair", "hiddenPair",
    "nakedTriple", "hiddenTriple", "xWing", "xyWing", "swordfish"]) assert.ok(TECHNIQUE_TITLES[t], t);
});

// ---- game adapter --------------------------------------------------------------

test("game: the Coach works on givens + correct digits, a wrong digit is left out", () => {
  const puzzle = generate("beginner", createRng(12));
  const s = newGame(puzzle);
  const empty = s.givens.findIndex((g) => g === 0);
  const wrong = (s.solution[empty] % 9) + 1;
  enterDigit(s, empty, wrong);
  assert.equal(coachGrid(s)[empty], 0);
  assert.deepEqual(coachGrid(s), s.givens);
  const { placement } = coachSteps(s);
  assert.equal(placement.digit, s.solution[placement.cell]);
});
