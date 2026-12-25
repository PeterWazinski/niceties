import { test, expect } from "@playwright/test";
import { address, playOn, question } from "./helpers.js";

test("after the first visit a whole game can be played offline", async ({ page, context }) => {
  test.setTimeout(180000);
  await page.goto(address(1));
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The worker takes over the page; reload once so that it serves this page too.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await question(page);
  await playOn(page, (asked) => asked === "game");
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

test("only the app's own files are loaded, and nothing more while playing", async ({ page }) => {
  /** @type {string[]} */
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(address(1));
  await question(page);
  const own = new URL(page.url()).origin;
  expect(requests.filter((url) => !url.startsWith(own) && !url.startsWith("data:") && !url.startsWith("blob:"))).toEqual([]);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await playOn(page, (asked, state) => state.turn === 2);
  requests.length = 0;
  await playOn(page, (asked) => asked === "round");
  await page.locator("#roundDialog button").click();
  await question(page);
  for (const button of ["#rulesButton", "#settingsButton", "#progress"]) {
    await page.locator(button).click();
    await page.locator("dialog .close").click();
  }
  expect(requests.filter((url) => url.startsWith("http"))).toEqual([]);
});
