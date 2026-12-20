import { test, expect } from "@playwright/test";

/** The baseline was approved by the user; regenerate it only after an intended change of the cards. */
test("the card sheet looks as approved", async ({ page }) => {
  await page.goto("tools/card-sheet.html?lang=de");
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await expect(page.locator("#sheet")).toHaveScreenshot("card-sheet.png");
});
