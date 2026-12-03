// Coach (PRD 3.4.1): explanation step by step, board marks, Fill, Close, shared help limit.
import { test, expect } from "@playwright/test";
import { openGame, cell, values, contrast } from "./helpers.js";
import { num, waitIdle, useHint, keepWrong, mistakes, wrongFor, puzzleFor, emptyIndices, hold } from "./play-helpers.js";
import { positionWhere, beginnerPosition, expertPosition, masterPosition, openPosition, panel, helpsUsed, pagesOf, toPage, runThrough } from "./coach-helpers.js";
import { techniqueLevel, candidates } from "../../js/techniques.js";
import { coachSteps, newGame, notesReport } from "../../js/game.js";
import { checkPage } from "../../js/coach.js";
import { PEERS } from "../../js/grid.js";
import { notedPosition } from "../unit/note-positions.js";

test.use({ reducedMotion: "reduce" });

const BEGINNER = beginnerPosition();
const EXPERT = expertPosition();
const MASTER = masterPosition();

const hex = (rgb) => "#" + rgb.match(/\d+/g).slice(0, 3).map((v) => Number(v).toString(16).padStart(2, "0")).join("");

test("beginner position: Look, Why, Result; the proof is marked; Fill places the digit and uses one help", async ({ page }) => {
  const { state, chain } = BEGINNER;
  const pages = pagesOf(chain);
  expect(pages.map((p) => p.partName)).toEqual(["Look", "Why", "Result"]);
  await openPosition(page, state);
  await expect(page.locator("#coach")).toBeVisible();
  await page.locator("#coach").click();
  await expect(panel(page)).toBeVisible();
  await expect(page.locator("#numpad")).toBeHidden();
  await expect(page.locator("#hint")).toBeHidden();
  const { cell: target, digit } = chain.placement;
  // Look: the question, no candidates yet
  await expect(page.locator("#coach-part")).toHaveText("Look: ");
  await expect(page.locator(".cell.coach-cands, .cell.coach-block, .cell.coach-no")).toHaveCount(0);
  // Why: the blocking digits are ringed, the other empty cells crossed
  await page.locator("#coach-next").click();
  const why = pages[1].marks;
  await expect(page.locator(".cell.coach-block")).toHaveCount(why.blockers.length);
  await expect(page.locator(".cell.coach-no")).toHaveCount(why.crossed.length);
  const ring = await cell(page, why.blockers[0]).evaluate((e) => getComputedStyle(e).boxShadow);
  expect(ring).toContain("inset");
  const cross = await cell(page, why.crossed[0]).evaluate((e) => getComputedStyle(e).backgroundImage);
  expect(cross).toContain("linear-gradient");
  await expect(cell(page, why.blockers[0])).toHaveAttribute("aria-label", /, blocking$/);
  await expect(cell(page, why.crossed[0])).toHaveAttribute("aria-label", /, ruled out$/);
  expect(await helpsUsed(page)).toBe("0");
  // Result: the digit
  await page.locator("#coach-next").click();
  await expect(page.locator("#coach-next")).toHaveText("Fill");
  await expect(cell(page, target)).toHaveClass(/coach-key/);
  await expect(cell(page, target).locator(".cands .key")).toHaveText(String(digit));
  await page.locator("#coach-next").click();
  await expect(panel(page)).toBeHidden();
  await waitIdle(page);
  await expect(cell(page, target)).toHaveAttribute("data-value", String(digit));
  await expect(cell(page, target)).toHaveAttribute("data-state", "locked");
  await expect(cell(page, target)).toHaveClass(/sel/);
  expect(await helpsUsed(page)).toBe("1");
  await expect(page.locator("#numpad")).toBeVisible();
  await expect(page.locator("#coach")).toBeVisible();
  await expect(page.locator(".coach-key, .coach-unit, .coach-block, .coach-no, .coach-cands")).toHaveCount(0);
});

test("expert position: eliminations with Next (red, struck through), then Fill", async ({ page }) => {
  const { state, chain } = EXPERT;
  await openPosition(page, state);
  await page.locator("#coach").click();
  const first = chain.steps[0];
  expect(first.eliminations && first.removed.length).toBeTruthy();
  const pages = pagesOf(chain);
  const k = pages.findIndex((p) => p.marks.removed.length);
  await toPage(page, k);
  await expect(page.locator("#coach-next")).toHaveText("Next");
  const removed = page.locator(".cands .removed");
  await expect(removed).toHaveCount(first.removed.length);
  const style = await removed.first().evaluate((e) => {
    const cs = getComputedStyle(e);
    return { deco: cs.textDecorationLine, color: cs.color, wrong: getComputedStyle(document.documentElement).getPropertyValue("--wrong").trim() };
  });
  expect(style.deco).toContain("line-through");
  expect(hex(style.color)).toBe(style.wrong);
  const keyWeight = await page.locator(".cands .key").first().evaluate((e) => Number(getComputedStyle(e).fontWeight));
  expect(keyWeight).toBeGreaterThanOrEqual(700);
  // the cells of the step's key and removed candidates are the only ones showing candidates
  const shownCells = await page.$$eval(".cell", (els) => els.filter((e) => [...e.querySelectorAll(".cands span")].some((s) => s.textContent)).map((e) => Number(e.dataset.i)));
  expect(shownCells.sort((a, b) => a - b)).toEqual(Object.keys(pages[k].marks.shown).map(Number).sort((a, b) => a - b));
  await page.locator("#coach-close").click();
  await page.locator("#coach").click();
  await runThrough(page, chain);
  await expect(cell(page, chain.placement.cell)).toHaveAttribute("data-value", String(chain.placement.digit));
  expect(await helpsUsed(page)).toBe("1");
});

test("several steps: the step counter and the note make clear that no cell is filled yet", async ({ page }) => {
  const { state, chain } = positionWhere((steps) => steps.length >= 3, ["master"]);
  const pages = pagesOf(chain);
  await openPosition(page, state);
  await page.locator("#coach").click();
  const n = chain.steps.length;
  await expect(page.locator("#coach-title")).toHaveText(new RegExp(`^Step 1 of ${n} · `));
  await expect(page.locator("#coach-note")).toBeVisible();
  await expect(page.locator("#live")).toContainText(`Step 1 of ${n}. `);
  await expect(page.locator("#live")).toContainText("no cell can be filled yet");
  await toPage(page, pages.findIndex((p) => p.step === n - 1));
  await expect(page.locator("#coach-title")).toHaveText(new RegExp(`^Step ${n} of ${n} · (Hidden|Naked) Single · Youngling$`));
  await expect(page.locator("#coach-note")).toBeHidden();
  await expect(page.locator("#coach-next")).toHaveText("Next");
});

test("one step: no counter, no note", async ({ page }) => {
  await openPosition(page, BEGINNER.state);
  await page.locator("#coach").click();
  await expect(page.locator("#coach-title")).toHaveText(/^(Hidden|Naked) Single · Youngling$/);
  await expect(page.locator("#coach-note")).toBeHidden();
});

test("master position: the chain runs through a master technique to Fill", async ({ page }) => {
  const { state, chain } = MASTER;
  await openPosition(page, state);
  await page.locator("#coach").click();
  const titles = await runThrough(page, chain);
  expect(chain.steps.some((s) => techniqueLevel(s.technique) === "master")).toBe(true);
  expect(titles.length).toBe(pagesOf(chain).length);
  await expect(cell(page, chain.placement.cell)).toHaveAttribute("data-value", String(chain.placement.digit));
});

test("XY-Wing: the three cells carry the letters A, B, C, in a corner without a candidate", async ({ page }) => {
  const { state, chain } = positionWhere((steps) => steps.some((s) => s.technique === "xyWing"), ["master"]);
  const pages = pagesOf(chain);
  const k = pages.findIndex((p) => Object.keys(p.marks.labels).length);
  await openPosition(page, state);
  await page.locator("#coach").click();
  await toPage(page, k);
  for (const [i, letter] of Object.entries(pages[k].marks.labels)) {
    const tag = cell(page, Number(i)).locator(".tag");
    await expect(tag).toHaveText(letter);
    await expect(tag).toBeVisible();
    const corner = Number(await tag.getAttribute("data-corner"));
    expect(pages[k].marks.shown[i] & (1 << (corner - 1))).toBe(0);
    await expect(cell(page, Number(i))).toHaveAttribute("aria-label", new RegExp(`marked ${letter}`));
  }
  await expect(page.locator(".tag:not(:empty)")).toHaveCount(3);
  await page.locator("#coach-close").click();
  await expect(page.locator(".tag:not(:empty)")).toHaveCount(0);
});

// the game with the noted position loaded
function notedGame() {
  const pos = notedPosition();
  const state = newGame(pos.puzzle);
  for (let i = 0; i < 81; i++) {
    if (!pos.puzzle.givens[i] && pos.grid[i]) state.entries[i] = pos.grid[i];
    if (!pos.grid[i]) state.notes[i] = pos.notes[i];
  }
  return { state, plain: pos.chain, chain: coachSteps(state) };
}

test("verified notes: the made elimination is skipped, the other notes stay visible", async ({ page }) => {
  const { state, plain, chain } = notedGame();
  expect(chain.steps.length).toBeLessThan(plain.steps.length);
  const pages = pagesOf(chain, "en", state.notes);
  await openPosition(page, state);
  await page.locator("#coach").click();
  await expect(page.locator("#coach-body")).toHaveText(pages[0].text);
  const other = state.notes.findIndex((m, i) => m && !(i in pages[0].marks.shown));
  await expect(cell(page, other).locator(".notes")).toBeVisible();
  await expect(cell(page, other)).toHaveAttribute("aria-label", /notes \d/);
  await runThrough(page, chain, state.notes);
});

test("a candidate missing from the notes is framed and named", async ({ page }) => {
  const { state, chain } = notedGame();
  const last = chain.steps.at(-1);
  const target = last.cell;
  // the notes of the cell that will be filled hold one digit it cannot take: then every candidate is missing
  state.notes[target] = 1 << ([1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => !(last.shown[target] & (1 << (d - 1)))) - 1);
  const now = coachSteps(state);
  const pages = pagesOf(now, "en", state.notes);
  const k = pages.findIndex((p) => p.marks.missing[target]);
  await openPosition(page, state);
  await page.locator("#coach").click();
  // a note digit that cannot stand there is a mistake: leave the notes as they are
  await page.locator("#coach-skip").click();
  await toPage(page, k);
  await expect(page.locator("#coach-body")).toContainText("Not in your notes (dashed)");
  const frame = await cell(page, target).locator(".cands .missing").first().evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(frame).toBe("dashed");
  await expect(cell(page, target)).toHaveAttribute("aria-label", /not in your notes: \d/);
});

// the noted game with one impossible digit added to the notes of one cell
function faultyGame() {
  const { state } = notedGame();
  const grid = state.givens.map((g, i) => g || state.entries[i]);
  const target = grid.findIndex((v) => !v);
  const digit = grid[PEERS[target].find((j) => grid[j])];
  state.notes[target] |= 1 << (digit - 1);
  return { state, target, digit };
}
const noteText = (page, i) => cell(page, i).locator(".notes").textContent();

test("check your notes: the mistake is shown; Fix notes repairs it for free and coaching goes on", async ({ page }) => {
  const { state, target, digit } = faultyGame();
  const check = checkPage(notesReport(state).errors, { notes: state.notes });
  await openPosition(page, state);
  await page.locator("#coach").click();
  await expect(page.locator("#coach-title")).toHaveText("Check your notes");
  await expect(page.locator("#coach-body")).toHaveText(check.text);
  await expect(page.locator("#coach-next")).toHaveText("Fix notes");
  await expect(page.locator("#coach-next")).toBeFocused();
  await expect(page.locator("#coach-skip")).toBeVisible();
  expect((await page.locator("#coach-skip").boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(cell(page, target)).toHaveClass(/coach-key/);
  await expect(cell(page, target).locator(".cands .removed")).toHaveText(String(digit));
  await expect(page.locator(".cell.coach-block")).toHaveCount(check.marks.blockers.length);
  await expect(page.locator("#live")).toContainText("Check your notes");
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight <= innerHeight, w: document.documentElement.scrollWidth <= innerWidth }));
  expect(m).toEqual({ h: true, w: true });
  await page.locator("#coach-next").click();
  await expect(page.locator("#coach-title")).not.toHaveText("Check your notes");
  await expect(page.locator("#coach-skip")).toBeHidden();
  await page.locator("#coach-close").click();
  expect(await noteText(page, target)).not.toContain(String(digit));
  expect(await helpsUsed(page)).toBe("0");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sudoku.game")).notes);
  expect(saved[target] & (1 << (digit - 1))).toBe(0);
});

test("check your notes: Skip and Close leave the notes as they are", async ({ page }) => {
  const { state, target } = faultyGame();
  await openPosition(page, state);
  const before = await noteText(page, target);
  await page.locator("#coach").click();
  await page.locator("#coach-close").click();
  await expect(panel(page)).toBeHidden();
  expect(await noteText(page, target)).toBe(before);
  await page.locator("#coach").click();
  await page.locator("#coach-skip").click();
  await expect(page.locator("#coach-title")).not.toHaveText("Check your notes");
  await expect(page.locator("#coach-skip")).toBeHidden();
  await page.locator("#coach-close").click();
  expect(await noteText(page, target)).toBe(before);
  expect(await helpsUsed(page)).toBe("0");
});

test("check your notes: a missing correct digit is reported without naming it; Enter fixes", async ({ page }) => {
  const { state } = notedGame();
  const target = state.notes.findIndex((m) => m);
  state.notes[target] &= ~(1 << (state.solution[target] - 1));
  await openPosition(page, state);
  await page.keyboard.press("c");
  const r = Math.floor(target / 9) + 1, c = (target % 9) + 1;
  await expect(page.locator("#coach-body")).toHaveText(`The correct digit is missing from your notes in row ${r}, column ${c}.`);
  await page.keyboard.press("Enter");
  await expect(page.locator("#coach-title")).not.toHaveText("Check your notes");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sudoku.game")).notes);
  expect(saved[target] & (1 << (state.solution[target] - 1))).toBeTruthy();
});

test("check your notes on a short landscape screen and in German: everything fits", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const { state } = faultyGame();
  await openPosition(page, state);
  await page.locator("#coach").click();
  await page.locator("#lang").click();
  await expect(page.locator("#coach-title")).toHaveText("Prüfe deine Notizen");
  await expect(page.locator("#coach-next")).toHaveText("Korrigieren");
  await expect(page.locator("#coach-skip")).toHaveText("Überspringen");
  for (const sel of ["#coach-next", "#coach-close", "#coach-skip"]) await expect(page.locator(sel)).toBeInViewport();
});

test("cell names: long on first mention, short afterwards (texts as computed by the engine)", async ({ page }) => {
  const text = (chain) => pagesOf(chain).map((p) => p.text).join(" ");
  const { state, chain } = positionWhere((steps) => /\br\dc\d\b/.test(text({ steps })), ["master", "expert"]);
  await openPosition(page, state);
  await page.locator("#coach").click();
  // every short name "r4c6" comes after the long "row 4, column 6" of the same cell
  const all = text(chain);
  for (const m of all.matchAll(/\br(\d)c(\d)\b/g)) {
    const long = all.toLowerCase().indexOf(`row ${m[1]}, column ${m[2]}`);
    expect(long).toBeGreaterThanOrEqual(0);
    expect(long).toBeLessThan(m.index);
  }
  await runThrough(page, chain); // the page shows exactly these texts
});

test("Close at any step: nothing used, board and notes unchanged", async ({ page }) => {
  const { state, chain } = EXPERT;
  await openPosition(page, state);
  const empties = emptyIndices(await values(page));
  // two notes the cell can really take
  const board = (await values(page)).map(Number);
  const allowed = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => candidates(board)[empties[0]] & (1 << (d - 1)));
  await cell(page, empties[0]).click();
  await hold(page, allowed[0]);
  await hold(page, allowed[1]);
  const label = await cell(page, empties[0]).getAttribute("aria-label");
  const before = await values(page);
  await page.locator("#coach").click();
  // the user's notes stay visible, except where the page shows candidates
  const covered = empties[0] in pagesOf(chain)[0].marks.shown;
  await expect(cell(page, empties[0]).locator(".notes")).toBeVisible({ visible: !covered });
  if (chain.steps.length > 1) await page.locator("#coach-next").click(); // close in the middle
  await page.locator("#coach-close").click();
  await expect(panel(page)).toBeHidden();
  expect(await values(page)).toEqual(before);
  expect(await helpsUsed(page)).toBe("0");
  await expect(cell(page, empties[0]).locator(".notes")).toBeVisible();
  await expect(cell(page, empties[0])).toHaveAttribute("aria-label", label);
  await expect(page.locator(".cands span.key, .cands span.removed")).toHaveCount(0);
  await expect(page.locator("#coach")).toBeFocused();
});

test("taps on the board and the number pad do nothing while the Coach is open", async ({ page }) => {
  const { state, chain } = BEGINNER;
  await openPosition(page, state);
  await page.locator("#coach").click();
  const before = await values(page);
  const other = emptyIndices(before).find((i) => i !== chain.placement.cell);
  await cell(page, other).click();
  await expect(cell(page, other)).not.toHaveClass(/sel/);
  await page.keyboard.press("Digit" + state.solution[other]);
  await page.keyboard.press("h");
  expect(await values(page)).toEqual(before);
  await expect(panel(page)).toBeVisible();
});

test("shared limit: 2 hints + 2 coach fills use all four helps; then Hint and Coach are refused", async ({ page }) => {
  await openGame(page);
  await useHint(page);
  await useHint(page);
  for (let n = 0; n < 2; n++) {
    await page.locator("#coach").click();
    while (await page.locator("#coach-next").textContent() === "Next") await page.locator("#coach-next").click();
    await page.locator("#coach-next").click();
    await expect(panel(page)).toBeHidden();
    await waitIdle(page);
  }
  expect(await helpsUsed(page)).toBe("4");
  await expect(page.locator("#help-dots > span.used")).toHaveCount(4);
  await expect(page.locator("#help-text")).toHaveText("Help: 4 of 4 used");
  await expect(page.locator("#hint")).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator("#coach")).toHaveAttribute("aria-disabled", "true");
  const before = await values(page);
  await page.locator("#coach").click({ force: true });
  await page.keyboard.press("c");
  await page.keyboard.press("h");
  await expect(panel(page)).toBeHidden();
  expect(await values(page)).toEqual(before);
});

test("a wrong digit kept over a reload is cleared for free before coaching", async ({ page }) => {
  await openGame(page);
  const P = puzzleFor(12);
  const i = emptyIndices(await values(page))[0];
  await keepWrong(page, i, wrongFor(P, i));
  await page.locator("#coach").click();
  await expect(panel(page)).toBeVisible();
  await expect(cell(page, i)).toHaveAttribute("data-state", "empty");
  await expect(mistakes(page)).toHaveText("1/3");
  expect(await helpsUsed(page)).toBe("0");
});

test("keyboard: C opens, Escape closes, Enter steps and fills", async ({ page }) => {
  const { state, chain } = EXPERT;
  await openPosition(page, state);
  await page.keyboard.press("c");
  await expect(panel(page)).toBeVisible();
  await expect(page.locator("#coach-next")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await page.keyboard.press("c");
  for (let k = 0; k < pagesOf(chain).length; k++) await page.keyboard.press("Enter");
  await expect(panel(page)).toBeHidden();
  await waitIdle(page);
  await expect(cell(page, chain.placement.cell)).toHaveAttribute("data-value", String(chain.placement.digit));
});

test("screen readers: the step text is announced, coaching candidates are in the cell labels", async ({ page }) => {
  const { state, chain } = EXPERT;
  await openPosition(page, state);
  await page.locator("#coach").click();
  const pages = pagesOf(chain);
  await expect(page.locator("#live")).toContainText(pages[0].text);
  await toPage(page, pages.findIndex((p) => p.marks.removed.length));
  const e = chain.steps[0].removed[0];
  await expect(cell(page, e.cell)).toHaveAttribute("aria-label", new RegExp(`candidates [\\d ]+, (\\d )*${e.digit}( \\d)* removed`));
});

test("short landscape screens: the text scrolls, the buttons stay visible and large enough", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const { state } = positionWhere((s) => s.some((x) => x.technique === "xyWing") || s.length >= 3, ["master"]);
  await openPosition(page, state);
  await page.locator("#coach").click();
  const box = await page.locator("#coach-text").evaluate((e) => ({ ch: e.clientHeight, sh: e.scrollHeight, oy: getComputedStyle(e).overflowY }));
  expect(box.oy).toBe("auto");
  expect(box.ch).toBeLessThanOrEqual(box.sh);
  for (const sel of ["#coach-next", "#coach-close"]) {
    await expect(page.locator(sel)).toBeInViewport();
    const b = await page.locator(sel).boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
  }
});

test("the page never scrolls while coaching", async ({ page }) => {
  await openPosition(page, MASTER.state);
  await page.locator("#coach").click();
  const m = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  expect(m.sh).toBeLessThanOrEqual(m.ih);
  expect(m.sw).toBeLessThanOrEqual(m.iw);
  for (const sel of ["#coach-next", "#coach-close", "#coach-panel"]) await expect(page.locator(sel)).toBeInViewport();
});

test("coaching colours: key and removed candidates reach 4.5:1 in every scheme", async ({ page }) => {
  const { state, chain } = EXPERT;
  await openPosition(page, state);
  await page.locator("#coach").click();
  await toPage(page, pagesOf(chain).findIndex((p) => p.marks.removed.length));
  for (const s of ["starwars", "bw", "blue", "sepia", "dark", "forest", "rainbow"]) {
    await page.evaluate((id) => { document.documentElement.dataset.scheme = id; }, s);
    const pairs = await page.evaluate(() => {
      const out = [];
      for (const span of document.querySelectorAll(".cands span")) {
        if (!span.textContent) continue;
        const c = span.closest(".cell");
        out.push([getComputedStyle(span).color, getComputedStyle(c).backgroundColor, span.className]);
      }
      return out;
    });
    expect(pairs.length).toBeGreaterThan(0);
    for (const [fg, bg, cls] of pairs) expect(contrast(hex(fg), hex(bg)), `${s} ${cls}`).toBeGreaterThanOrEqual(4.5);
  }
});
