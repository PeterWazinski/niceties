import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, playOn } from "./helpers.js";

/** WCAG 2.1 A and AA, which includes contrast. */
async function check(page, what) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((violation) => `${what}: ${violation.id} – ${violation.nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
}

/** A modal dialog from the title bar, checked and closed again. */
async function checkModal(page, button, id) {
  await page.locator(button).click();
  await check(page, id);
  await page.locator(`${id} button.icon`).first().click();
}

for (const theme of ["navy", "darkgreen"]) {
  test(`no accessibility violations on the table and in all dialogs (${theme})`, async ({ page }) => {
    test.setTimeout(150000);
    await page.goto(address(5, `&rounds=3&theme=${theme}`));
    await playOn(page, (state) => state.phase === "BID" && state.bids[0] === null);
    await check(page, "bid");
    await playOn(page, (state) => state.round === 2 && state.phase === "PLAY" && state.tricks.length === 1);
    await page.locator("#hand button.playable").first().waitFor();
    await check(page, "table");
    await checkModal(page, "#historyButton", "#historyDialog");
    await checkModal(page, "#settingsButton", "#settingsDialog");
    await checkModal(page, "#helpButton", "#helpDialog");
    await page.keyboard.press("n");
    await check(page, "confirm");
    await page.locator("#confirmDialog button.icon").click();
    await playOn(page, (state) => state.phase === "ROUND_DONE");
    await check(page, "round result");
    await playOn(page, (state) => state.phase === "GAME_OVER");
    await check(page, "game over");
    await page.goto("?level=beginner&speed=instant&lang=en");
    await check(page, "game over after a reload");
  });
}

test("the trump choice and the question after a reload are accessible", async ({ page }) => {
  const { findGame } = await import("./helpers.js");
  const { seed, state } = findGame((s) => s.phase === "CHOOSE_TRUMP" && s.dealer === 0, { rounds: 10 });
  await page.goto(address(seed, "&rounds=10"));
  await playOn(page, (s) => s.phase === "CHOOSE_TRUMP" && s.round === state.round);
  await check(page, "trump");
  await page.goto("?level=beginner&speed=instant&lang=de");
  await check(page, "resume");
});
