// One-off check of the deployed page: installs, works offline, plays. Usage: node tools/live-check.mjs <browser> <url>
import { chromium, webkit } from "@playwright/test";
const [name = "chromium", url = "https://peterwazinski.github.io/niceties/augur/"] = process.argv.slice(2);
const browser = await { chromium, webkit }[name].launch();
const context = await browser.newContext();
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${url}?level=intermediate&speed=instant&rounds=3&seed=3`);
await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 20000 });
await page.waitForTimeout(4000); // let the precache finish
await page.reload(); await page.waitForTimeout(1500);
const cached = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))));
console.log("cache entries", cached, "controlled", await page.evaluate(() => !!navigator.serviceWorker.controller));
await context.setOffline(true);
await page.goto(`${url}?level=intermediate&speed=instant&rounds=3&seed=4`);
let played = 0;
for (let i = 0; i < 60 && played < 6; i++) {
  const bid = page.locator("#bidDialog .choice:not(:disabled)").first();
  const card = page.locator("#hand button.playable").first();
  const next = page.locator("#roundDialog button");
  const target = await Promise.race([bid.waitFor({ timeout: 8000 }).then(() => bid), card.waitFor({ timeout: 8000 }).then(() => card), next.waitFor({ timeout: 8000 }).then(() => next)]).catch(() => null);
  if (!target) break;
  await target.click(); played++;
}
console.log("offline actions", played, "round", await page.evaluate(() => window.augur?.state.round), "errors", errors);
await browser.close();
