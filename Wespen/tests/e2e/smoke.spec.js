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
  await question(page);
  const first = await stateOf(page);
  await page.goto(address(7));
  await question(page);
  expect(await stateOf(page)).toEqual(first);
});

test("there are no accessibility violations", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  expect(await violations(page)).toEqual([]);
  await playOn(page, (asked) => asked === "row");
  expect(await violations(page)).toEqual([]);
  await playOn(page, (asked) => asked === "round");
  expect(await violations(page)).toEqual([]);
  await page.locator("#roundDialog button").click();
  await question(page);
  for (const [button, sheet] of [["#settingsButton", "#settingsDialog"], ["#progress", "#scoresDialog"], ["#rulesButton", "#rulesDialog"]]) {
    await page.locator(button).click();
    if (sheet === "#settingsDialog") await page.locator("summary").click();
    expect(await violations(page)).toEqual([]);
    await page.locator(`${sheet} .close`).click();
  }
});

test("questions and the end of the game have no accessibility violations", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("index.html?test&lang=de&speed=instant");
  await playOn(page, (asked, state) => asked === "card" && state.turn === 2);
  await page.reload();
  await expect(page.locator("#resumeDialog")).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.locator("#resumeDialog button").first().click();
  await question(page);
  await page.keyboard.press("n");
  expect(await violations(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await playOn(page, (asked) => asked === "game");
  expect(await violations(page)).toEqual([]);
});

test("a turn can be played with the keyboard alone, and the status tells what happens", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  await expect(page.locator("#status")).toHaveAttribute("role", "status");
  await page.locator("#hand button").first().focus();
  await page.keyboard.press("Enter");
  // The first card of this game is too low: the rows take the focus.
  expect(await question(page)).toBe("row");
  await expect(page.locator("button.row").first()).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await question(page)).toBe("card");
  await expect(page.locator("#hand button").first()).toBeFocused();
  expect((await stateOf(page)).turn).toBe(2);
});
