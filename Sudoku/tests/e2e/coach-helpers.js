// Helpers for the Coach tests (PRD 3.4.1): game positions where the Coach's next
// move uses a given technique, loaded through the saved game.
import { expect } from "@playwright/test";
import { waitIdle } from "./play-helpers.js";
import { generate } from "../../js/generator.js";
import { createRng } from "../../js/rng.js";
import { newGame, serialize } from "../../js/game.js";
import { coachChain, coachPages } from "../../js/coach.js";
import { techniqueLevel } from "../../js/techniques.js";

// Plays generated games forward with the Coach until a chain matches `want(steps)`.
// Returns { state, chain }; state is a fresh game with the digits so far entered.
export function positionWhere(want, levels = ["beginner", "expert", "master"], seeds = 40) {
  for (const level of levels) {
    for (let seed = 1; seed <= seeds; seed++) {
      const puzzle = { ...generate(level, createRng(seed)), level };
      const grid = puzzle.givens.slice();
      while (grid.includes(0)) {
        const chain = coachChain(grid);
        if (!chain.placement) break;
        if (want(chain.steps)) {
          const state = newGame(puzzle);
          for (let i = 0; i < 81; i++) if (!puzzle.givens[i] && grid[i]) state.entries[i] = grid[i];
          return { state, chain };
        }
        grid[chain.placement.cell] = chain.placement.digit;
      }
    }
  }
  throw new Error("no position found");
}

export const beginnerPosition = () => positionWhere((s) => s.length === 1 && s[0].technique === "hiddenSingle", ["beginner"]);
export const expertPosition = () => positionWhere((s) => s.length >= 2 && techniqueLevel(s[0].technique) === "expert", ["expert"]);
export const masterPosition = () => positionWhere((s) => s.some((x) => techniqueLevel(x.technique) === "master"), ["master"]);

// Opens the page with a prepared game (instead of a new one).
export async function openPosition(page, state) {
  await page.addInitScript((text) => {
    if (!sessionStorage.getItem("coach-test-loaded")) {
      localStorage.setItem("sudoku.game", text);
      sessionStorage.setItem("coach-test-loaded", "1");
    }
  }, serialize(state));
  await page.goto("index.html?seed=12");
  await expect(page.locator("#app")).toHaveAttribute("data-ready", "true");
  await page.waitForFunction(() => document.styleSheets.length >= 2 &&
    [...document.styleSheets].every((s) => { try { return s.cssRules.length > 0; } catch (e) { return false; } }));
}

export const panel = (page) => page.locator("#coach-panel");
export const helpsUsed = (page) => page.locator("#help-dots").getAttribute("data-used");

// The pages the Coach must show for a chain (the same function the app uses).
export const pagesOf = (chain, lang = "en", notes = []) => coachPages(chain, { lang, notes });

// From the first page, taps Next up to page k.
export async function toPage(page, k) {
  for (let n = 0; n < k; n++) await page.locator("#coach-next").click();
}

// Checks every page of the chain, taps through it and finishes with Fill; returns the titles seen.
export async function runThrough(page, chain, notes = []) {
  const titles = [];
  for (const p of pagesOf(chain, "en", notes)) {
    const name = `${p.title} · ${p.level}`;
    await expect(page.locator("#coach-title")).toHaveText(p.counter ? `${p.counter} · ${name}` : name);
    await expect(page.locator("#coach-part")).toHaveText(p.partName ? `${p.partName}: ` : "");
    await expect(page.locator("#coach-body")).toHaveText(p.text);
    if (p.note) await expect(page.locator("#coach-note")).toHaveText(p.note);
    else await expect(page.locator("#coach-note")).toBeHidden();
    await expect(page.locator(".cell.coach-block")).toHaveCount(p.marks.blockers.length);
    await expect(page.locator(".cell.coach-no")).toHaveCount(p.marks.crossed.length);
    await expect(page.locator(".cell.coach-cands")).toHaveCount(Object.keys(p.marks.shown).length);
    await expect(page.locator("#coach-next")).toHaveText(p.last ? "Fill" : "Next");
    titles.push(p.title);
    await page.locator("#coach-next").click();
  }
  await expect(panel(page)).toBeHidden();
  await waitIdle(page);
  return titles;
}
