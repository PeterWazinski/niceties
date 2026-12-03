// Hand-made Coach positions for the text tests (English and German).
import { CELLS } from "../../js/grid.js";
import { decorate } from "../../js/coach.js";

const bits = (...ds) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);

// `open` = the empty cells of the units involved, every other cell holds a dummy
// digit; `blockers` = [cell, digit]; `cand` = the candidate state.
function position(step, { open, blockers = [], cand }) {
  const grid = new Array(CELLS).fill(99);
  for (const i of open) grid[i] = 0;
  for (const [i, d] of blockers) grid[i] = d;
  const masks = new Array(CELLS).fill(0);
  for (const [i, ds] of Object.entries(cand)) masks[i] = bits(...ds);
  return decorate(step, grid, masks);
}
const elim = (...pairs) => pairs.map(([cell, digit]) => ({ cell, digit }));

export const POSITIONS = {
  pointing: () => position(
    { technique: "pointing", digit: 5, box: 18, line: 9, cells: [0, 9], eliminations: elim([36, 5]) },
    { open: [0, 1, 9, 36], blockers: [[8, 5]], cand: { 0: [1, 5], 9: [2, 5], 36: [3, 5] } }),
  claiming: () => position(
    { technique: "claiming", digit: 2, line: 4, box: 21, cells: [36, 37], eliminations: elim([27, 2]) },
    { open: [27, 36, 37, 44], blockers: [[8, 2]], cand: { 36: [1, 2], 37: [2, 3], 27: [2, 4] } }),
  nakedPair: () => position(
    { technique: "nakedPair", cells: [11, 15], digits: [4, 8], unit: 1, eliminations: elim([9, 4], [9, 8]) },
    { open: [9, 11, 15], cand: { 9: [1, 4, 8], 11: [4, 8], 15: [4, 8] } }),
  hiddenPair: () => position(
    { technique: "hiddenPair", cells: [4, 76], digits: [3, 9], unit: 13, eliminations: elim([4, 1], [76, 2]) },
    { open: [4, 40, 76], blockers: [[36, 3], [37, 9]], cand: { 4: [1, 3, 9], 76: [2, 3, 9], 40: [1, 2] } }),
  xWing: () => position(
    { technique: "xWing", digit: 7, base: [1, 4], cover: [10, 17], cells: [10, 17, 37, 44], eliminations: elim([1, 7]) },
    { open: [1, 10, 17, 37, 44], cand: { 1: [2, 7], 10: [1, 7], 17: [3, 7], 37: [4, 7], 44: [5, 7] } }),
  xyWing: () => position(
    { technique: "xyWing", pivot: 20, pincers: [23, 47], digit: 6, cells: [20, 23, 47], eliminations: elim([50, 6]) },
    { open: [20, 23, 47, 50], cand: { 20: [2, 9], 23: [6, 9], 47: [2, 6], 50: [1, 6] } })
};
