import test from "node:test";
import assert from "node:assert/strict";
import { CELLS } from "../../js/grid.js";
import { createRng } from "../../js/rng.js";
import { generate } from "../../js/generator.js";
import { candidates } from "../../js/techniques.js";
import { coachChain, coachPages, checkPage } from "../../js/coach.js";
import { provenRemovals, analyzeNotes, fixedNotes } from "../../js/notes.js";
import { newGame, notesReport, fixNotes, serialize, deserialize } from "../../js/game.js";
import { PEERS } from "../../js/grid.js";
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

// an empty cell and a digit that already stands among its peers
function impossibleIn(grid) {
  const cell = grid.findIndex((v) => !v);
  const blocker = PEERS[cell].find((j) => grid[j]);
  return { cell, blocker, digit: grid[blocker] };
}

test("an impossible note digit is a mistake in every style", () => {
  const { grid, solution } = notedPosition();
  const { cell, digit } = impossibleIn(grid);
  const notes = new Array(CELLS).fill(0);
  notes[cell] = bit(digit);
  const report = analyzeNotes(grid, notes, solution);
  assert.equal(report.looksComplete, false);
  assert.equal(report.errors.length, 1);
  assert.equal(report.errors[0].cell, cell);
  assert.equal(report.errors[0].missing, false, "partial notes: a missing digit is not reported");
  assert.deepEqual(report.errors[0].impossible.map((e) => e.digit), [digit]);
  assert.equal(grid[report.errors[0].impossible[0].blocker], digit);
  assert.equal(fixedNotes(grid, notes, report.errors)[cell], 0);
});

test("a missing correct digit is a mistake only if the notes look complete", () => {
  const { grid, full, notes, solution, chain } = notedPosition();
  const cell = grid.findIndex((v, i) => !v && !chain.steps[0].removed.some((e) => e.cell === i));
  const mine = notes.slice();
  mine[cell] &= ~bit(solution[cell]);
  const report = analyzeNotes(grid, mine, solution);
  assert.deepEqual(report.errors, [{ cell, impossible: [], missing: true }]);
  const fixed = fixedNotes(grid, mine, report.errors);
  assert.ok(fixed[cell] & bit(solution[cell]), "the correct digit is back");
  for (let i = 0; i < CELLS; i++) if (i !== cell) assert.equal(fixed[i], mine[i], "other cells untouched");
  assert.deepEqual(analyzeNotes(grid, fixed, solution).errors, []);
  const few = new Array(CELLS).fill(0);
  few[cell] = full[cell] & ~bit(solution[cell]);
  assert.deepEqual(analyzeNotes(grid, few, solution).errors, []);
});

test("Fix notes keeps the removals the user made and the techniques prove", () => {
  const { grid, full, notes, solution, chain } = notedPosition();
  const { cell } = chain.steps[0].removed[0];
  const mine = notes.slice();
  mine[cell] &= ~bit(solution[cell]);
  const report = analyzeNotes(grid, mine, solution);
  const fixed = fixedNotes(grid, mine, report.errors);
  const gone = chain.steps[0].removed.filter((e) => e.cell === cell);
  for (const e of gone) assert.equal(fixed[cell] & bit(e.digit), 0, "stays removed");
  assert.ok(fixed[cell] & bit(solution[cell]));
  assert.equal(fixed[cell] & ~full[cell], 0, "only digits the board allows");
});

test("check page: names every mistake, never the missing digit, in both languages", () => {
  const notes = new Array(CELLS).fill(0);
  notes[0] = bit(7);
  const errors = [{ cell: 0, impossible: [{ digit: 7, blocker: 8 }], missing: false }, { cell: 40, impossible: [], missing: true }];
  const page = checkPage(errors, { notes });
  assert.equal(page.title, "Check your notes");
  assert.equal(page.text, "Row 1, column 1 can't be 7: there is a 7 in row 1, column 9. The correct digit is missing from your notes in row 5, column 5.");
  assert.deepEqual([page.button, page.skip, page.last], ["fixNotes", true, false]);
  assert.deepEqual(page.marks.keyCells, [0, 40]);
  assert.deepEqual(page.marks.shown, { 0: bit(7) });
  assert.deepEqual(page.marks.removed, [{ cell: 0, digit: 7 }]);
  assert.deepEqual(page.marks.blockers, [8]);
  assert.equal(checkPage(errors, { notes, lang: "de" }).text,
    "Reihe 1, Spalte 1 kann keine 7 sein: In Reihe 1, Spalte 9 steht schon eine 7. In deinen Notizen zu Reihe 5, Spalte 5 fehlt die richtige Ziffer.");
});

test("game: Fix notes costs nothing, survives a save, and is refused in a lost game", () => {
  const { puzzle, grid } = notedPosition();
  const s = newGame(puzzle);
  for (let i = 0; i < CELLS; i++) if (!puzzle.givens[i] && grid[i]) s.entries[i] = grid[i];
  const { cell, digit } = impossibleIn(grid);
  s.notes[cell] = bit(digit);
  const { errors } = notesReport(s);
  const lost = { ...s, notes: s.notes.slice(), lost: true };
  assert.equal(fixNotes(lost, errors), false);
  assert.equal(lost.notes[cell], bit(digit));
  assert.equal(fixNotes(s, errors), true);
  assert.equal(s.notes[cell], 0);
  assert.deepEqual([s.hints, s.mistakes], [0, 0]);
  assert.deepEqual(deserialize(serialize(s)).notes, s.notes);
});
