import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, assertLayout, playOn, stateOf, watchErrors } from "./helpers.js";

// The iPad in portrait (PRD 5.2): runs only in the project ipad-portrait.

test("there is no rotate hint, and nothing sticks out", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watchErrors(page);
  await page.goto(address(5, "&rounds=15"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  await expect(page.locator(".rotate")).toBeHidden();
  await assertLayout(page);
  await playOn(page, (state) => state.round === 15 && state.phase === "BID" && state.bids[0] === null);
  await expect(page.locator("#hand button")).toHaveCount(15);
  await assertLayout(page);
  // All 15 cards of the last round lie inside the screen.
  const box = await page.locator("#hand").boundingBox();
  const cards = await page.locator("#hand button").all();
  const last = await cards[14].boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(last.x + last.width).toBeLessThanOrEqual(page.viewportSize().width);
  expect(errors).toEqual([]);
});

test("a bubble instead of trick boxes says what is left to do", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 4 && state.phase === "PLAY" && state.tricks.length >= 1 && state.trick.length >= 1);
  await expect(page.locator(".box").first()).toBeHidden();
  const state = await stateOf(page);
  for (let player = 0; player < 4; player++) {
    const left = state.bids[player] - state.tricksWon[player];
    const expected = left > 0 ? `noch ${left}` : left === 0 ? "genau" : `${-left} zu viel`;
    await expect(page.locator(`#seat${player} .bubble`)).toHaveText(expected);
  }
});

test("one score line instead of the score panel; a tap opens the whole table", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "BID" && state.bids[0] === null);
  await expect(page.locator(".scores")).toBeHidden();
  const totals = (await stateOf(page)).totals;
  await expect(page.locator("#scoreLine")).toHaveText(
    `Spielstand ▾Du ${totals[0]} · B1 ${totals[1]} · B2 ${totals[2]} · B3 ${totals[3]}`);
  await page.locator("#scoreLine").click();
  await expect(page.locator("#scoreDialog tbody tr")).toHaveCount(10);
  await expect(page.locator("#scoreDialog tfoot td")).toHaveText(["Σ", ...totals.map(String)]);
  await page.locator("#scoreDialog .icon").click();
  await expect(page.locator("#scoreDialog")).toHaveCount(0);
});

/** The rows of the hand: the cards grouped by their top edge. */
async function handRows(page) {
  const boxes = await page.locator("#hand button").evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect())
    .map((box) => ({ top: Math.round(box.top), width: box.width })));
  const tops = [];
  for (const box of boxes) if (!tops.some((top) => Math.abs(top - box.top) < 20)) tops.push(box.top);
  return { rows: tops.length, perRow: tops.map((top) => boxes.filter((box) => Math.abs(box.top - top) < 20).length), width: boxes[0].width };
}

test("the hand lies in two rows from 6 cards, and the cards are larger the fewer there are (PRD 5.2)", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto(address(5, "&rounds=15"));
  await playOn(page, (state) => state.round === 5 && state.phase === "BID" && state.bids[0] === null);
  expect((await handRows(page)).rows).toBe(1);
  await playOn(page, (state) => state.round === 10 && state.phase === "BID" && state.bids[0] === null);
  const ten = await handRows(page);
  expect(ten.perRow).toEqual([5, 5]);
  await playOn(page, (state) => state.round === 15 && state.phase === "BID" && state.bids[0] === null);
  const fifteen = await handRows(page);
  expect(fifteen.perRow).toEqual([8, 7]);
  // Before the revision the cards of round 15 were about 60 px wide; at most 150 px.
  expect(fifteen.width).toBeGreaterThan(95);
  expect(ten.width).toBeGreaterThan(fifteen.width);
  expect(ten.width).toBeLessThanOrEqual(150.5);
  await assertLayout(page);
});

test("a whole game of 3 rounds can be played by touch", async ({ page }) => {
  test.setTimeout(120000);
  const errors = watchErrors(page);
  await page.goto(address(7, "&rounds=3&speed=instant"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  await expect(page.locator("#gameOverDialog")).toBeVisible();
  const state = await stateOf(page);
  expect(state.history).toHaveLength(3);
  await assertLayout(page);
  expect(errors).toEqual([]);
});

test("the table has no accessibility violations in portrait", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "PLAY" && state.tricks.length >= 1 && state.trick.length >= 1);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id} – ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("the forehead round in portrait keeps the open cards visible", async ({ page }) => {
  await page.goto(address(5, "&rounds=3&headband=on"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  const dialog = await page.locator("#bidDialog").boundingBox();
  for (const card of await page.locator(".seat-card").all()) {
    const box = await card.boundingBox();
    const overlap = Math.min(dialog.x + dialog.width, box.x + box.width) > Math.max(dialog.x, box.x)
      && Math.min(dialog.y + dialog.height, box.y + box.height) > Math.max(dialog.y, box.y);
    expect(overlap).toBe(false);
  }
  await assertLayout(page);
});

test("the table looks as intended", async ({ page }) => {
  await page.goto(address(11, "&rounds=10"));
  await playOn(page, (state) => state.round === 6 && state.phase === "PLAY" && state.tricks.length >= 2 && state.trick.length >= 1);
  await page.locator("#hand button.playable").first().waitFor();
  await expect(page).toHaveScreenshot("portrait-table.png", { animations: "disabled", maxDiffPixelRatio: 0.001 });
});
