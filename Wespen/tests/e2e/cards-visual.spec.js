import { test, expect } from "@playwright/test";

/** Regenerate the baseline only after an intended change of the cards, and look at it. */
test("the card sheet looks as before", async ({ page }) => {
  await page.goto("tools/card-sheet.html");
  await page.waitForFunction(() => document.images.length > 200 && [...document.images].every((image) => image.complete));
  await expect(page.locator("#sheet")).toHaveScreenshot("card-sheet.png");
});
