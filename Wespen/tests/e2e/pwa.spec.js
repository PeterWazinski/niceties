import { test, expect } from "@playwright/test";
import { address, playOn, question } from "./helpers.js";

test("after the first visit the app works offline", async ({ page, context }) => {
  await page.goto(address(1));
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The worker takes over the page; reload once so that it serves this page too.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await question(page);
  await playOn(page, (asked, state) => state.turn === 3);
  // The font of the headings comes from the cache too.
  expect(await page.evaluate(() => document.fonts.load("700 20px 'Baloo 2'").then((fonts) => fonts.length))).toBe(1);
  await context.setOffline(false);
});

test("the manifest and its icons load", async ({ page, request }) => {
  await page.goto(address(1));
  const manifest = await (await request.get("manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});
