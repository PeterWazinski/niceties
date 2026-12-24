import { test, expect } from "@playwright/test";
import { playOn, question, stateOf, watchErrors } from "./helpers.js";

const OPEN = "index.html?test&lang=de&speed=instant";

/** Settings are stored before the app starts. */
async function openAt(page, level) {
  await page.goto("tools/card-sheet.html");
  await page.evaluate((value) => localStorage.setItem("wespen.settings", JSON.stringify({ level: value })), level);
  await page.goto(OPEN);
}

for (const level of ["easy", "hard"]) {
  test(`bots of level ${level} think in a worker`, async ({ page }) => {
    const errors = watchErrors(page);
    const started = page.waitForEvent("worker");
    await openAt(page, level);
    expect((await started).url()).toContain("bot.worker.js");
    await question(page);
    await expect(page.locator('.seat [aria-label="Verdeckte Karte"]')).toHaveCount(3);
    await playOn(page, (asked, state) => asked === "card" && state.turn === 4);
    expect((await stateOf(page)).level).toBe(level);
    expect(errors).toEqual([]);
  });
}

test("if the worker does not load, the bots think in the page", async ({ page }) => {
  await page.route("**/bot.worker.js", (route) => route.abort());
  await openAt(page, "hard");
  await playOn(page, (asked, state) => asked === "card" && state.turn === 4);
  expect((await stateOf(page)).level).toBe("hard");
});

test("the bots decide the same with and without a worker", async ({ page }) => {
  const play = async () => {
    await page.goto("index.html?seed=11&lang=de&speed=instant");
    await playOn(page, (asked, state) => asked === "round" || state.turn === 5);
    return (await stateOf(page)).rows;
  };
  const inWorker = await play();
  await page.route("**/bot.worker.js", (route) => route.abort());
  await page.evaluate(async () => {
    for (const registration of await navigator.serviceWorker.getRegistrations()) await registration.unregister();
    for (const key of await caches.keys()) await caches.delete(key);
  });
  expect(await play()).toEqual(inWorker);
});

test("a tap before the bots have decided counts, and the game goes on", async ({ page }) => {
  // The worker answers late.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message) {
      setTimeout(() => post.call(this, message), 700);
    };
  });
  await page.goto("index.html?seed=11&lang=de&speed=instant");
  await question(page, { bots: false });
  await page.locator("#hand button").nth(4).click();
  await expect(page.locator("#status")).toHaveText("Bots überlegen");
  await expect(page.locator("#hand .own")).toHaveCount(1);
  await playOn(page, (asked, state) => state.turn === 2 || asked === "row");
});
