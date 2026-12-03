import test from "node:test";
import assert from "node:assert/strict";
import { CELLS } from "../../js/grid.js";
import { createRng } from "../../js/rng.js";
import { generate } from "../../js/generator.js";
import { candidates } from "../../js/techniques.js";
import { coachChain, coachPages } from "../../js/coach.js";
import { provenRemovals, analyzeNotes } from "../../js/notes.js";
import { NOTES_MIN_CELLS } from "../../js/config.js";
import { notedPosition } from "./note-positions.js";

const bit = (d) => 1 << (d - 1);
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

test("proven removals never take away a solution digit", () => {
  for (const level of ["expert", "master"]) {
    for (let seed = 1; seed <= 15; seed++) {
      const p = generate(level, createRng(seed));
      const { mask } = provenRemovals(p.givens);
      for (let i = 0; i < CELLS; i++) if (!p.givens[i]) assert.equal(mask[i] & bit(p.solution[i]), 0);
    }
  }
});

test("a removal made in the notes and provable is taken over: its step is skipped", () => {
  const { grid, notes, solution, chain } = notedPosition();
  const report = analyzeNotes(grid, notes, solution);
  assert.equal(report.errors.length, 0);
  for (const e of chain.steps[0].removed) {
    assert.ok(report.verified.some((v) => v.cell === e.cell && v.digit === e.digit), "verified");
  }
  const better = coachChain(grid, { verified: report.verified });
  assert.ok(better.steps.length < chain.steps.length, "the chain is shorter");
  assert.equal(better.placement.digit, solution[better.placement.cell]);
});

test("full notes without removals change nothing", () => {
  const { grid, full, solution, chain } = notedPosition();
  const report = analyzeNotes(grid, full, solution);
  assert.deepEqual([report.verified, report.errors], [[], []]);
  assert.equal(report.complete, report.noted);
  assert.ok(report.looksComplete);
  assert.deepEqual(coachChain(grid, { verified: report.verified }), chain);
});

test("a removal the techniques cannot prove is ignored; notes lacking the solution are not used", () => {
  const { grid, full, solution } = notedPosition();
  const proven = provenRemovals(grid).mask;
  const cand = candidates(grid);
  const open = (i) => DIGITS.filter((d) => d !== solution[i] && cand[i] & ~proven[i] & bit(d));
  const i = grid.findIndex((v, k) => !v && open(k).length);
  const notes = full.slice();
  notes[i] &= ~bit(open(i)[0]);
  assert.ok(!analyzeNotes(grid, notes, solution).verified.some((v) => v.cell === i && v.digit === open(i)[0]));
  // a cell without the correct digit: even its provable removals are not taken over
  const j = grid.findIndex((v, k) => !v && proven[k]);
  const lacking = full.slice();
  lacking[j] = cand[j] & ~proven[j] & ~bit(solution[j]);
  assert.ok(!analyzeNotes(grid, lacking, solution).verified.some((v) => v.cell === j));
});

test("notes look complete from 8 noted cells on, with at least 80 % complete", () => {
  const { grid, full, solution } = notedPosition();
  const proven = provenRemovals(grid).mask;
  const cand = candidates(grid);
  // cells that can be made incomplete by dropping an unprovable candidate that is not the solution
  const spare = (i) => DIGITS.find((d) => d !== solution[i] && cand[i] & ~proven[i] & bit(d));
  const cells = grid.map((v, i) => i).filter((i) => !grid[i] && spare(i)).slice(0, 10);
  assert.equal(cells.length, 10);
  const notes = (n, incomplete) => {
    const out = new Array(CELLS).fill(0);
    cells.slice(0, n).forEach((i, k) => { out[i] = k < incomplete ? full[i] & ~bit(spare(i)) : full[i]; });
    return analyzeNotes(grid, out, solution).looksComplete;
  };
  assert.equal(NOTES_MIN_CELLS, 8);
  assert.equal(notes(7, 0), false);
  assert.equal(notes(8, 0), true);
  assert.equal(notes(10, 2), true, "80 %");
  assert.equal(notes(10, 3), false);
});

test("proofs name a removal taken from the notes; missing candidates are listed", () => {
  const { grid, notes, solution } = notedPosition();
  const proven = provenRemovals(grid).mask;
  const chain = coachChain(grid, { verified: analyzeNotes(grid, notes, solution).verified });
  const last = chain.steps[chain.steps.length - 1];
  // drop an unproven candidate from a shown cell: it is named on the page
  const shown = Object.keys(last.stages.result.shown).map(Number)[0];
  const mine = notes.slice();
  mine[shown] = 0;
  const extra = DIGITS.find((d) => !(last.shown[shown] & bit(d)));
  mine[shown] = bit(extra);
  const page = coachPages(chain, { notes: mine }).at(-1);
  assert.equal(page.marks.missing[shown], last.stages.result.shown[shown]);
  assert.match(page.text, /Not in your notes \(dashed\): /);
  assert.deepEqual(coachPages(chain).at(-1).marks.missing, {}, "no notes, nothing missing");
  assert.ok(proven);
});

test("batch with random notes: the Coach stays correct and its proofs complete", () => {
  let fromNotes = 0;
  for (const level of ["expert", "master"]) {
    for (let seed = 3000; seed < 3012; seed++) {
      const p = generate(level, createRng(seed));
      const rng = createRng(seed + 1);
      const grid = p.givens.slice();
      while (grid.includes(0)) {
        const cand = candidates(grid), proven = provenRemovals(grid).mask;
        const notes = grid.map((v, i) => {
          if (v || rng.int(4) === 0) return 0;
          let m = cand[i];
          for (const d of DIGITS) {
            if (proven[i] & bit(d) && rng.int(2)) m &= ~bit(d);   // eliminations made
            else if (rng.int(12) === 0) m &= ~bit(d);             // slips, also of the solution
          }
          return m;
        });
        const report = analyzeNotes(grid, notes, p.solution);
        const { steps, placement } = coachChain(grid, { verified: report.verified });
        assert.ok(placement, "always a move");
        assert.equal(placement.digit, p.solution[placement.cell]);
        for (const s of steps) for (const e of s.removed) assert.notEqual(e.digit, p.solution[e.cell]);
        const pages = coachPages({ steps }, { notes });
        for (const page of pages) assert.doesNotMatch(page.text, /undefined|NaN|\[object|  /, page.text);
        fromNotes += pages.filter((page) => page.text.includes("in your notes (correct:")).length;
        grid[placement.cell] = placement.digit;
      }
    }
  }
  assert.ok(fromNotes > 0, "some proof relied on the notes");
});
