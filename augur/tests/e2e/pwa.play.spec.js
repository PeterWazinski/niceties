import { test, expect } from "@playwright/test";
import { address, playOn, stateOf, watchErrors } from "./helpers.js";

/** Loads the page online and waits until the worker has cached the app and controls the page. */
async function loadOnline(page, url) {
  await page.goto(url);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 25000 }).toBe(true);
  await expect.poll(() => page.evaluate(async () => {
    const key = (await caches.keys()).find((name) => name.startsWith("augur-"));
    return key ? (await (await caches.open(key)).keys()).length : 0;
  })).toBeGreaterThanOrEqual(30);
}

for (const path of ["", "niceties/augur/"]) {
  test(`offline after one visit, with searching bots in the worker (/${path})`, async ({ page }) => {
    const errors = watchErrors(page);
    const url = path + address(6, "&rounds=10").replace("level=beginner", "level=intermediate");
    await loadOnline(page, url);
    await page.context().setOffline(true);
    await page.reload();
    await playOn(page, (state) => state.round === 3 && state.tricks.length === 1);
    expect((await stateOf(page)).round).toBe(3);
    expect(errors).toEqual([]);
  });
}

test("a whole game talks only to the own origin", async ({ page, context, baseURL }) => {
  const foreign = [];
  context.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== new URL(baseURL).origin) foreign.push(url.href);
  });
  await page.goto(address(6, "&rounds=3&auto=1"));
  await expect(page.locator("#gameOverDialog")).toBeVisible({ timeout: 30000 });
  await page.locator("#settingsButton").click();
  await page.keyboard.press("Escape");
  await page.locator("#helpButton").click();
  expect(foreign).toEqual([]);
});

test("a new version replaces the old cache, reloads the page and keeps the game", async ({ page }) => {
  await loadOnline(page, address(6, "&rounds=3"));
  await playOn(page, (state) => state.round === 2);
  // As a user has it open: without a seed, which would start that game anew after the reload.
  await page.goto("?level=beginner&speed=instant&lang=de");
  await page.locator("#resumeDialog button", { hasText: "Fortsetzen" }).click();
  await page.evaluate(async () => {
    await caches.open("augur-v0-old");
    await caches.open("other-site");
    window.before = true;
  });
  await page.evaluate(() => navigator.serviceWorker.register("sw.js?v=99")).catch(() => {});
  await expect.poll(() => page.evaluate(async () => {
    const keys = await caches.keys();
    return { old: keys.includes("augur-v0-old"), other: keys.includes("other-site"), reloaded: !window.before };
  }).catch(() => null), { timeout: 20000 }).toEqual({ old: false, other: true, reloaded: true });
  // The reloaded page registers plain sw.js again, in this test one more "version": let that pass.
  await page.waitForTimeout(3000);
  await page.locator("#resumeDialog button", { hasText: "Fortsetzen" }).click();
  expect((await stateOf(page)).round).toBe(2);
});

test("a worker that cannot start does not stop the game", async ({ page }) => {
  await page.route("**/bot.worker.js", (route) => route.abort());
  await page.addInitScript(() => Object.defineProperty(navigator, "serviceWorker", { value: undefined }));
  await page.goto(address(6, "&rounds=3"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  await expect(page.locator("#gameOverDialog")).toBeVisible();
});
