// Coaching with the user's notes (PRD 3.4.2), pure. No note style is demanded:
// every note is judged by what the game can know for certain.
import { CELLS, PEERS } from "./grid.js";
import { candidates, applyStep, TECHNIQUES } from "./techniques.js";
import { NOTES_MIN_CELLS, NOTES_COMPLETE_RATIO } from "./config.js";

const bit = (d) => 1 << (d - 1);
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// What the elimination techniques can remove from the computed candidates, applied
// until none makes progress. { mask: removed bits per cell, by: Map "cell:digit" ->
// technique }.
export function provenRemovals(grid) {
  const g = grid.slice();
  const cand = candidates(g);
  const mask = new Array(CELLS).fill(0);
  const by = new Map();
  const finders = TECHNIQUES.filter((t) => !t.places);
  for (;;) {
    let step = null;
    for (const t of finders) if ((step = t.find(g, cand))) break;
    if (!step) return { mask, by };
    for (const { cell, digit } of step.eliminations) {
      if (!(cand[cell] & bit(digit))) continue;
      mask[cell] |= bit(digit);
      by.set(`${cell}:${digit}`, step.technique);
    }
    applyStep(g, cand, step);
  }
}

// grid = givens + correct digits; notes = 81 masks; solution = 81 digits. Returns
//   noted, complete   number of noted cells / of complete ones
//   looksComplete     enough noted cells, nearly all complete
//   errors            [{ cell, impossible: [{ digit, blocker }], missing }]
//                     missing = the correct digit is not noted (only if looksComplete)
//   verified          [{ cell, digit, technique }] proven removals the user made, from
//                     noted cells that contain the correct digit and have no mistake
export function analyzeNotes(grid, notes, solution) {
  const cand = candidates(grid);
  const proven = provenRemovals(grid);
  const cells = [];
  for (let i = 0; i < CELLS; i++) if (!grid[i] && notes[i]) cells.push(i);
  const isComplete = (i) => (cand[i] & ~proven.mask[i] & ~notes[i]) === 0;
  const complete = cells.filter(isComplete).length;
  const looksComplete = cells.length >= NOTES_MIN_CELLS && complete >= cells.length * NOTES_COMPLETE_RATIO;

  const errors = [], verified = [];
  for (const i of cells) {
    const impossible = DIGITS.filter((d) => notes[i] & ~cand[i] & bit(d))
      .map((digit) => ({ digit, blocker: PEERS[i].find((j) => grid[j] === digit) }));
    const hasSolution = (notes[i] & bit(solution[i])) !== 0;
    const missing = !hasSolution && looksComplete;
    if (impossible.length || missing) { errors.push({ cell: i, impossible, missing }); continue; }
    if (!hasSolution) continue;
    for (const digit of DIGITS) {
      if (proven.mask[i] & ~notes[i] & bit(digit)) verified.push({ cell: i, digit, technique: proven.by.get(`${i}:${digit}`) });
    }
  }
  return { noted: cells.length, complete, looksComplete, errors, verified };
}

// The notes after "Fix notes": a copy in which the faulty cells are repaired.
// Impossible digits go; a cell lacking the correct digit gets all its candidates
// back, except proven removals the user had already made.
export function fixedNotes(grid, notes, errors) {
  const cand = candidates(grid);
  const proven = provenRemovals(grid);
  const out = notes.slice();
  for (const { cell, missing } of errors) {
    out[cell] = missing ? cand[cell] & (notes[cell] | ~proven.mask[cell]) : notes[cell] & cand[cell];
  }
  return out;
}
