import { test, expect } from "@playwright/test";
import { address } from "./helpers.js";

test("after the first visit the app works offline", async ({ page, context }) => {
  await page.goto(address(1));
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The worker takes over the page; reload once so that it serves this page too.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.locator("#rollButton").click();
  await expect(page.locator("#result")).not.toHaveText("–");
  await context.setOffline(false);
});

test("the manifest and its icons load", async ({ page, request }) => {
  await page.goto(address(1));
  const manifest = await (await request.get("manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});
