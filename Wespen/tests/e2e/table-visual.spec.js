import { test, expect } from "@playwright/test";
import { address, playOn, question } from "./helpers.js";

/** Pictures of the approved look. Regenerate only after an intended change, on GitHub Actions ([update-snapshots]). */
test("the table looks as approved", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("start.png");
  await playOn(page, (asked) => asked === "row");
  await expect(page).toHaveScreenshot("choose-row.png");
  await playOn(page, (asked, state) => asked === "card" && state.rows.some((row) => row.length === 5));
  await expect(page).toHaveScreenshot("full-row.png");
});

test("settings and rules look as approved", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  await page.locator("#settingsButton").click();
  // The picture must not change with every release.
  await page.locator(".version").evaluate((element) => { element.textContent = "Version"; });
  await expect(page).toHaveScreenshot("settings.png");
  await page.locator("#settingsDialog .close").click();
  await page.locator("#rulesButton").click();
  await expect(page).toHaveScreenshot("rules.png");
});
