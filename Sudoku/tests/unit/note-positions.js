// A position with notes for the Coach: expert chain of several steps, every empty
// cell noted with all candidates, except that the first step's removals are made.
import { createRng } from "../../js/rng.js";
import { generate } from "../../js/generator.js";
import { candidates } from "../../js/techniques.js";
import { coachChain } from "../../js/coach.js";

export function notedPosition() {
  for (let seed = 1; seed < 60; seed++) {
    const puzzle = { ...generate("expert", createRng(seed)), level: "expert" };
    const grid = puzzle.givens.slice();
    while (grid.includes(0)) {
      const chain = coachChain(grid);
      if (chain.steps.length === 2) {
        const full = candidates(grid);
        const notes = full.slice();
        for (const e of chain.steps[0].removed) notes[e.cell] &= ~(1 << (e.digit - 1));
        return { puzzle, grid, full, notes, solution: puzzle.solution, chain };
      }
      grid[chain.placement.cell] = chain.placement.digit;
    }
  }
  throw new Error("no position found");
}
