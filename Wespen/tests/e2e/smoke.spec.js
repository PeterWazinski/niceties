import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, assertLayout, watchErrors } from "./helpers.js";

test("the page loads without errors and fits the screen", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(address(1));
  await expect(page).toHaveTitle("6 Wespen sind zu viel");
  await expect(page.locator("#rollButton")).toHaveText("Würfeln");
  await assertLayout(page);
  expect(errors).toEqual([]);
});

test("the same seed gives the same result", async ({ page }) => {
  await page.goto(address(7));
  await page.locator("#rollButton").click();
  const first = await page.locator("#result").textContent();
  await page.goto(address(7));
  await page.locator("#rollButton").click();
  await expect(page.locator("#result")).toHaveText(first ?? "");
  expect(Number(first)).toBeGreaterThanOrEqual(1);
});

test("theme and language change at once and stay after a reload", async ({ page }) => {
  await page.goto("index.html?seed=1");
  await page.locator("#languageButton").click();
  const language = await page.evaluate(() => document.documentElement.lang);
  await page.locator("#themeButton").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "darkgreen");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "darkgreen");
  await expect(page.locator("html")).toHaveAttribute("lang", language);
});

test("there are no accessibility violations", async ({ page }) => {
  await page.goto(address(1));
  for (const theme of ["navy", "darkgreen"]) {
    await page.goto(address(1, `&theme=${theme}`));
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${theme}: ${v.id}`)).toEqual([]);
  }
});
