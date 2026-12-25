import { test, expect } from "@playwright/test";
import { address, inSettings, question, stateOf } from "./helpers.js";

test("the rules open with the button and the key H, and close again", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  const before = await stateOf(page);
  await page.locator("#rulesButton").click();
  await expect(page.locator("#rulesDialog h2")).toHaveText("Spielregeln");
  await expect(page.locator("#rulesDialog .example")).toHaveCount(4);
  await page.locator("#rulesDialog .close").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.keyboard.press("h");
  await expect(page.locator("#rulesDialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  expect(await stateOf(page)).toEqual(before);
});

test("the rules follow the language", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  await inSettings(page, (sheet) => sheet.getByText("English").click());
  await page.locator("#rulesButton").click();
  await expect(page.locator("#rulesDialog h2")).toHaveText("Rules");
  await expect(page.locator("#rulesDialog h3").first()).toHaveText("What it is about");
});

test("the whole text can be reached, and the close button stays in sight", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  await page.locator("#rulesButton").click();
  const last = page.locator("#rulesDialog section").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.locator("#rulesDialog .close")).toBeInViewport({ ratio: 1 });
  // Nothing of the text shows above the title.
  const gap = await page.evaluate(() => document.querySelector("#rulesDialog header").getBoundingClientRect().top - document.querySelector("#rulesDialog").getBoundingClientRect().top);
  expect(Math.abs(gap)).toBeLessThan(1);
  // Before, played and after stand side by side.
  const lines = await page.locator("#rulesDialog .example").evaluateAll((all) => all.map((box) => new Set([...box.children].map((part) => part.offsetTop)).size));
  expect(lines).toEqual([1, 1, 1, 1]);
  // No example is wider than the sheet.
  const wide = await page.locator("#rulesDialog .example").evaluateAll((all) => all.filter((box) => box.scrollWidth > box.clientWidth).length);
  expect(wide).toBe(0);
  await page.locator("#rulesDialog .close").click();
  await expect(page.locator("dialog")).toHaveCount(0);
});

test("the game waits while the rules are open", async ({ page }) => {
  await page.goto(address(5).replace("speed=instant", "speed=fast"));
  await question(page);
  await page.locator("#hand button").nth(5).click();
  await page.locator("#rulesButton").click();
  await page.waitForTimeout(800);
  const before = await stateOf(page);
  await page.waitForTimeout(1200);
  expect(await stateOf(page)).toEqual(before);
  await page.locator("#rulesDialog .close").click();
  await question(page);
  expect((await stateOf(page)).turn).toBe(2);
});
