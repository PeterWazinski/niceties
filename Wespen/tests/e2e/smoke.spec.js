import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, playOn, question, stateOf, watchErrors } from "./helpers.js";

const violations = async (page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze())
  .violations.map((v) => `${v.id}: ${v.nodes[0].html}`);

test("the page loads without errors and asks for a card", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(address(1));
  await question(page);
  await expect(page).toHaveTitle("6 Wespen sind zu viel");
  await expect(page.locator("#status")).toHaveText("Wähle eine Karte");
  await expect(page.locator("#hand button")).toHaveCount(10);
  await expect(page.locator(".seat img")).toHaveCount(3);
  await expect(page.locator(".row")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("the same seed deals the same cards", async ({ page }) => {
  await page.goto(address(7));
  const first = await stateOf(page);
  await page.goto(address(7));
  expect(await stateOf(page)).toEqual(first);
});

test("the language changes at once and stays after a reload", async ({ page }) => {
  await page.goto("index.html?seed=1");
  await question(page);
  const before = await page.locator("#status").textContent();
  await page.locator("#languageButton").click();
  await expect(page.locator("#status")).not.toHaveText(before);
  const language = await page.evaluate(() => document.documentElement.lang);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", language);
});

test("a new game starts only after a question", async ({ page }) => {
  await page.goto(address(1));
  await playOn(page, (asked, state) => state.turn === 3);
  const before = await stateOf(page);
  await page.locator("#newGameButton").click();
  await page.locator("#newGameDialog button.second").click();
  expect(await stateOf(page)).toEqual(before);
  await page.locator("#newGameButton").click();
  await page.locator("#newGameDialog button").first().click();
  await expect.poll(async () => (await stateOf(page)).turn).toBe(1);
  expect((await stateOf(page)).seed).not.toBe(before.seed);
  await question(page);
  await expect(page.locator("#hand button")).toHaveCount(10);
});

test("there are no accessibility violations", async ({ page }) => {
  await page.goto(address(1));
  await question(page);
  expect(await violations(page)).toEqual([]);
  await playOn(page, (asked) => asked === "row");
  expect(await violations(page)).toEqual([]);
  await playOn(page, (asked) => asked === "round");
  expect(await violations(page)).toEqual([]);
});
