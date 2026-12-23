import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, assertLayout, playOn, stateOf, watchErrors } from "./helpers.js";

// The iPhone in landscape (PRD 5.2, F27): runs only in the project iphone-landscape (750 × 342, Safari with bars).

test("there is no rotate hint, and nothing sticks out, also with 15 cards in one row", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watchErrors(page);
  await page.goto(address(5, "&rounds=15"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  await expect(page.locator(".rotate")).toBeHidden();
  await assertLayout(page);
  await playOn(page, (state) => state.round === 15 && state.phase === "PLAY" && state.trick.length >= 1);
  await expect(page.locator("#hand button")).toHaveCount(15);
  await assertLayout(page);
  const cards = await page.locator("#hand button").evaluateAll((all) => all.map((card) => card.getBoundingClientRect()));
  expect(new Set(cards.map((box) => Math.round(box.bottom))).size).toBeLessThanOrEqual(2); // one row (playable cards lifted)
  expect(cards[0].left).toBeGreaterThanOrEqual(0);
  expect(cards[14].right).toBeLessThanOrEqual(page.viewportSize().width);
  expect(cards[0].width).toBeGreaterThanOrEqual(40);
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

test("the score line opens the whole table", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "BID" && state.bids[0] === null);
  await expect(page.locator(".scores")).toBeHidden();
  const totals = (await stateOf(page)).totals;
  await expect(page.locator("#scoreLine .line")).toHaveText(`Du ${totals[0]} · B1 ${totals[1]} · B2 ${totals[2]} · B3 ${totals[3]}`);
  await page.locator("#scoreLine").click();
  await expect(page.locator("#scoreDialog tbody tr")).toHaveCount(10);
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

test("the table has no accessibility violations on the phone", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "PLAY" && state.tricks.length >= 1 && state.trick.length >= 1);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id} – ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("the table looks as intended on the phone", async ({ page }) => {
  await page.goto(address(11, "&rounds=10"));
  await playOn(page, (state) => state.round === 6 && state.phase === "PLAY" && state.tricks.length >= 2 && state.trick.length >= 1);
  await page.locator("#hand button.playable").first().waitFor();
  await expect(page).toHaveScreenshot("phone-landscape-table.png", { animations: "disabled", maxDiffPixelRatio: 0.001 });
});
