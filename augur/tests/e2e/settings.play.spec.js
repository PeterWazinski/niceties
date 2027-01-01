import { test, expect } from "@playwright/test";
import { address, assertLayout, findGame, stateOf } from "./helpers.js";

/** Do the open cards of the forehead round stay completely visible next to the window? */
async function expectCardsUncovered(page, window) {
  const dialog = await page.locator(window).boundingBox();
  const cards = await page.locator(".seat-card .card").all();
  expect(cards).toHaveLength(3);
  for (const card of cards) {
    const box = await card.boundingBox();
    const x = Math.min(dialog.x + dialog.width, box.x + box.width) - Math.max(dialog.x, box.x);
    const y = Math.min(dialog.y + dialog.height, box.y + box.height) - Math.max(dialog.y, box.y);
    expect(x > 0 && y > 0, "the window covers a card").toBe(false);
  }
}

test("the forehead round is on by default and its bid window leaves the open cards free", async ({ page }) => {
  await page.goto("?seed=5&level=beginner&speed=instant&lang=de");
  await page.locator("#bidDialog").waitFor();
  expect((await stateOf(page)).settings.headband).toBe(true);
  await expectCardsUncovered(page, "#bidDialog");
});

test("the trump window of the forehead round leaves the open cards free, too", async ({ page }) => {
  const { seed } = findGame((s) => s.round === 1 && s.phase === "CHOOSE_TRUMP" && s.dealer === 0, { headband: true });
  await page.goto(address(seed, "&rounds=3&headband=on"));
  await page.locator("#trumpDialog").waitFor();
  await expectCardsUncovered(page, "#trumpDialog");
});

test("the settings are grouped and end with the version", async ({ page }) => {
  await page.goto(address(1));
  await page.locator("#settingsButton").click();
  const groups = await page.locator("#settingsDialog .group").evaluateAll((sections) => sections.map((section) =>
    [section.querySelector("h3").textContent, ...[...section.querySelectorAll("select")].map((s) => s.id)]));
  expect(groups).toEqual([
    ["Allgemein", "set-rounds", "set-theme", "set-language"],
    ["Hausregeln", "set-dealerRule", "set-wizardLead", "set-headband"],
    ["Bots", "set-level", "set-speed"],
  ]);
  await expect(page.locator("#settingsDialog .sheet > :last-child")).toHaveText(/^Augur \d+\.\d+ · Version \d+$/);
});

test("the language is chosen in the settings only", async ({ page }) => {
  await page.goto(address(1));
  await expect(page.locator(".titlebar button")).toHaveCount(4);
  await expect(page.locator("#languageButton")).toHaveCount(0);
});

test("the chosen opponents decide who sits at the table", async ({ page }) => {
  await page.goto("?seed=1&speed=instant&lang=de");
  const seats = () => page.locator(".seat:not(.seat-me) .name").evaluateAll((names) =>
    Object.fromEntries(names.map((name) => name.textContent.replace("Geber", "").split(" · "))));
  expect(await seats()).toEqual({ "Bot 1": "Anfänger", "Bot 2": "Fortgeschritten", "Bot 3": "Experte" });
  for (const [value, text, table] of [
    ["beginner", "2× Anfänger · 1× Fortgeschritten", ["Anfänger", "Anfänger", "Fortgeschritten"]],
    ["expert", "3× Experte", ["Experte", "Experte", "Experte"]],
  ]) {
    await page.locator("#settingsButton").click();
    await page.locator("#set-level").selectOption(value);
    await expect(page.locator("#settingsDialog .lineup")).toHaveText(text);
    await page.locator("#settingsDialog header .icon").click();
    await page.locator("#newGameButton").click();
    const confirm = page.locator("#confirmDialog button.confirm");
    if (await confirm.count()) await confirm.click();
    await expect.poll(seats).toEqual({ "Bot 1": table[0], "Bot 2": table[1], "Bot 3": table[2] });
  }
});

test("rules and settings use 2pt smaller text with a mouse, not on a touch screen", async ({ page }) => {
  await page.goto(address(1));
  const mouse = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
  const root = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  for (const [button, window] of [["#settingsButton", "#settingsDialog"], ["#helpButton", "#helpDialog"]]) {
    await page.locator(button).click();
    const size = await page.locator(`${window} .sheet`).evaluate((sheet) => parseFloat(getComputedStyle(sheet).fontSize));
    expect(size).toBeCloseTo(mouse ? root - 8 / 3 : root, 1);
    await page.keyboard.press("Escape");
  }
});

test("under the status bar of an installed app the title row starts 25px lower", async ({ page }) => {
  await page.goto(address(5, "&rounds=15"));
  await page.locator("#bidDialog").waitFor();
  const top = async () => (await page.locator(".titlebar").boundingBox()).y;
  const before = await top();
  // Playwright cannot run a page as an installed app: set what the media query would set.
  await page.addStyleTag({ content: ":root { --safe-top: 32px; --top-gap: 25px; }" });
  expect(await top()).toBe(57);
  expect(before).toBeLessThan(57);
  await assertLayout(page);
});
