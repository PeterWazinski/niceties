import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, assertLayout, playOn, stateOf, watchErrors } from "./helpers.js";

/** The rows of the hand: the cards grouped by their top edge. @param {import("@playwright/test").Page} page */
async function handRows(page) {
  const boxes = await page.locator("#hand button").evaluateAll((cards) => cards.map((card) => {
    const box = card.getBoundingClientRect();
    return { top: Math.round(box.top), left: box.left, right: box.right, width: box.width };
  }));
  /** @type {number[]} */
  const tops = [];
  for (const box of boxes) if (!tops.some((top) => Math.abs(top - box.top) < 15)) tops.push(box.top);
  return {
    perRow: tops.map((top) => boxes.filter((box) => Math.abs(box.top - top) < 15).length),
    left: Math.min(...boxes.map((box) => box.left)),
    right: Math.max(...boxes.map((box) => box.right)),
    width: boxes[0].width,
  };
}

// The iPhone in portrait (PRD 5.2): runs only in the project iphone (390 × 664, Safari with bars).

test("nothing sticks out; the hand lies in two rows up to 10 cards and in three rows from 11", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watchErrors(page);
  await page.goto(address(5, "&rounds=15"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  await assertLayout(page);
  for (const [round, perRow] of /** @type {const} */ ([[5, [5]], [10, [5, 5]], [15, [5, 5, 5]]])) {
    await playOn(page, (state) => state.round === round && state.phase === "BID" && state.bids[0] === null);
    const rows = await handRows(page);
    expect(rows.perRow, `round ${round}`).toEqual(perRow);
    expect(rows.left).toBeGreaterThanOrEqual(0);
    expect(rows.right).toBeLessThanOrEqual(page.viewportSize().width);
    expect(rows.width, `round ${round}`).toBeGreaterThanOrEqual(round === 15 ? 50 : 60);
    await assertLayout(page);
  }
  expect(errors).toEqual([]);
});

test("text is readable and buttons are large enough to tap", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 4 && state.phase === "BID" && state.bids[0] === null);
  const sizes = await page.evaluate(() => {
    const visible = (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
    const texts = [...document.querySelectorAll("#app *")].filter((element) => visible(element)
      && [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()));
    const buttons = [...document.querySelectorAll("#app button")].filter(visible)
      .filter((button) => !button.closest("#hand"));
    return {
      base: parseFloat(getComputedStyle(document.documentElement).fontSize),
      small: texts.filter((element) => parseFloat(getComputedStyle(element).fontSize) < 10)
        .map((element) => `${element.className || element.tagName}: ${element.textContent}`),
      buttons: buttons.map((button) => {
        const box = button.getBoundingClientRect();
        return { name: button.id || button.textContent, width: box.width, height: box.height };
      }),
    };
  });
  // PRD 5.2: base text at least 12px, labels at least 10px, tap targets at least 44 × 44.
  expect(sizes.base).toBeGreaterThanOrEqual(12);
  expect(sizes.small).toEqual([]);
  for (const button of sizes.buttons) {
    expect(button.width, button.name).toBeGreaterThanOrEqual(43.5);
    expect(button.height, button.name).toBeGreaterThanOrEqual(43.5);
  }
});

test("a whole game of 3 rounds can be played by touch", async ({ page }) => {
  test.setTimeout(120000);
  const errors = watchErrors(page);
  await page.goto(address(7, "&rounds=3"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  await expect(page.locator("#gameOverDialog")).toBeVisible();
  expect((await stateOf(page)).history).toHaveLength(3);
  await assertLayout(page);
  expect(errors).toEqual([]);
});

test("the score line opens the whole table as a sheet from the bottom", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "BID" && state.bids[0] === null);
  await expect(page.locator(".scores")).toBeHidden();
  const totals = (await stateOf(page)).totals;
  await expect(page.locator("#scoreLine .line")).toHaveText(`Du ${totals[0]} · B1 ${totals[1]} · B2 ${totals[2]} · B3 ${totals[3]}`);
  await page.locator("#scoreLine").click();
  await expect(page.locator("#scoreDialog tbody tr")).toHaveCount(10);
  const sheet = await page.locator("#scoreDialog").boundingBox();
  expect(Math.abs(sheet.y + sheet.height - page.viewportSize().height)).toBeLessThanOrEqual(2);
  expect(sheet.width).toBeGreaterThanOrEqual(page.viewportSize().width - 2);
});

test("the bid window leaves the hand and the forehead cards free", async ({ page }) => {
  await page.goto(address(5, "&rounds=3&headband=on"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  const dialog = await page.locator("#bidDialog").boundingBox();
  const covers = (box) => Math.min(dialog.x + dialog.width, box.x + box.width) > Math.max(dialog.x, box.x)
    && Math.min(dialog.y + dialog.height, box.y + box.height) > Math.max(dialog.y, box.y);
  for (const card of await page.locator(".seat-card, #hand .card").all()) expect(covers(await card.boundingBox())).toBe(false);
  await assertLayout(page);
});

test("the table has no accessibility violations on the phone in portrait", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "PLAY" && state.tricks.length >= 1 && state.trick.length >= 1);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id} – ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("the table looks as intended on the phone in portrait", async ({ page }) => {
  await page.goto(address(11, "&rounds=10"));
  await playOn(page, (state) => state.round === 6 && state.phase === "PLAY" && state.tricks.length >= 2 && state.trick.length >= 1);
  await page.locator("#hand button.playable").first().waitFor();
  await expect(page).toHaveScreenshot("phone-portrait-table.png", { animations: "disabled", maxDiffPixelRatio: 0.001 });
});
