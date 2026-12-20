import { test, expect } from "@playwright/test";

test("the page reacts while a bot is thinking in the worker", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("tests/e2e/bot-harness.html");

  await page.locator("#think").click();
  await expect(page.locator("#result")).toHaveText("thinking");
  await page.locator("#ping").click();
  await expect(page.locator("#pings")).toHaveText("1");
  await expect(page.locator("#result")).toHaveText("thinking"); // still busy: the click did not have to wait

  await expect(page.locator("#result")).toHaveText("card from hand");
  expect(errors).toEqual([]);
});
