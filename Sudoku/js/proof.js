// Reasons for the Coach's proofs (PRD 3.4.1), pure. A digit cannot go into a cell
// because a filled cell of its row, column or box holds it (a "blocking digit"), or
// because it was removed earlier: by a step of the chain or in the user's notes.
import { ROW, COL, BOX, UNITS, PEERS } from "./grid.js";

// removals: Map "cell:digit" -> { type: "step", step } | { type: "notes", technique }
export const removalKey = (cell, digit) => `${cell}:${digit}`;

// Groups removed candidates [{ cell, digit }] by digit and source:
// [{ type, digit, step | technique, cells }]
export function removedBy(entries, removals) {
  const groups = new Map();
  for (const { cell, digit } of entries) {
    const source = removals.get(removalKey(cell, digit));
    if (!source) continue;
    const key = `${digit}:${source.type}:${source.type === "step" ? source.step : source.technique}`;
    if (!groups.has(key)) groups.set(key, { ...source, digit, cells: [] });
    groups.get(key).cells.push(cell);
  }
  return [...groups.values()];
}

// Why none of `cells` (empty) can take `digit`. Blocking digits are chosen greedily,
// so that few of them explain many cells; the other cells are explained by removals.
export function ruleOut(grid, digit, cells, removals = new Map()) {
  const blockers = new Map(cells.map((i) => [i, PEERS[i].filter((j) => grid[j] === digit)]));
  const reasons = [];
  let open = cells.filter((i) => blockers.get(i).length);
  while (open.length) {
    const count = new Map();
    for (const i of open) for (const j of blockers.get(i)) count.set(j, (count.get(j) || 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    const covered = open.filter((i) => blockers.get(i).includes(best));
    reasons.push({ type: "digit", digit, blocker: best, cells: covered });
    open = open.filter((i) => !covered.includes(i));
  }
  const rest = cells.filter((i) => !blockers.get(i).length).map((cell) => ({ cell, digit }));
  return reasons.concat(removedBy(rest, removals));
}

// Why `cell` can hold nothing but `digit`: for every other digit one blocking digit
// (row first, then column, then box) or the removal.
export function whyOnly(grid, cell, digit, removals = new Map()) {
  const proof = { row: [], column: [], box: [], removed: [] };
  const units = [["row", UNITS[ROW[cell]]], ["column", UNITS[9 + COL[cell]]], ["box", UNITS[18 + BOX[cell]]]];
  const gone = [];
  for (let d = 1; d <= 9; d++) {
    if (d === digit) continue;
    let found = false;
    for (const [name, unit] of units) {
      const blocker = unit.find((j) => grid[j] === d);
      if (blocker === undefined) continue;
      proof[name].push({ digit: d, blocker });
      found = true;
      break;
    }
    if (!found) gone.push({ cell, digit: d });
  }
  proof.removed = removedBy(gone, removals);
  return proof;
}
