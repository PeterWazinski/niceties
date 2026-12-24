import { test, expect } from "@playwright/test";
import { address, inSettings, playOn, question, stateOf } from "./helpers.js";

/** Without a seed, so that the stored game and settings count. */
const OPEN = "index.html?test&speed=instant";
const german = { counter: true, level: "medium", speed: "normal", language: "de" };
const stored = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(`wespen.${name}`)), key);

/** Puts something into the storage before the app starts. */
async function store(page, items) {
  await page.goto("tools/card-sheet.html");
  await page.evaluate((all) => {
    for (const [key, value] of Object.entries(all)) localStorage.setItem(`wespen.${key}`, JSON.stringify(value));
  }, items);
}

test("language, pace and counter change at once and stay after a reload", async ({ page }) => {
  await page.goto("index.html?test&lang=de");
  await question(page);
  await inSettings(page, async (sheet) => {
    await sheet.getByText("Schnell").click();
    await sheet.getByRole("switch").click();
    await sheet.getByText("English").click();
    // The sheet itself speaks the new language and still has all values.
    await expect(sheet.locator("h2")).toHaveText("Settings");
    await expect(sheet.getByLabel("Fast")).toBeChecked();
    await expect(sheet.getByRole("switch")).not.toBeChecked();
  });
  await expect(page.locator("#status")).toHaveText("Choose a card");
  await expect(page).toHaveTitle("6 Wasps Are Too Many");
  expect(await stored(page, "settings")).toEqual({ counter: false, level: "medium", speed: "fast", language: "en" });
  await page.goto("index.html?test");
  await expect(page.locator("#status")).toHaveText("Choose a card");
  await expect(page.locator(".comb:visible")).toHaveCount(0);
});

test("the pace of the settings is used", async ({ page }) => {
  const time = async (speed) => {
    await store(page, { settings: { ...german, speed } });
    await page.goto("index.html?seed=5&lang=de");
    await question(page);
    const start = Date.now();
    await page.locator("#hand button").nth(5).click();
    await question(page);
    return Date.now() - start;
  };
  const [fast, normal] = [await time("fast"), await time("normal")];
  expect(normal).toBeGreaterThan(5000);
  expect(fast).toBeLessThan(0.75 * normal);
});

test("the difficulty counts from the next game on", async ({ page }) => {
  await store(page, { settings: german });
  await page.goto(OPEN);
  await question(page);
  await inSettings(page, async (sheet) => {
    await expect(sheet.locator(".note")).toHaveText("");
    await sheet.getByText("Schwer").click();
    await expect(sheet.locator(".note")).toHaveText("Gilt ab dem nächsten Spiel. Jetzt läuft: Mittel.");
  });
  expect((await stateOf(page)).level).toBe("medium");
  await page.locator("#settingsButton").click();
  await page.locator("#settingsDialog").getByRole("button", { name: "Neues Spiel" }).click();
  await page.locator("#newGameDialog button").first().click();
  await expect.poll(async () => (await stateOf(page)).level).toBe("hard");
});

test("a new game starts only after a question", async ({ page }) => {
  await page.goto(address(1));
  await playOn(page, (asked, state) => state.turn === 3);
  const before = await stateOf(page);
  const ask = async () => {
    await page.locator("#settingsButton").click();
    await page.locator("#settingsDialog .action").click();
  };
  await ask();
  await page.locator("#newGameDialog button.second").click();
  expect(await stateOf(page)).toEqual(before);
  await ask();
  await page.locator("#newGameDialog button").first().click();
  await expect.poll(async () => (await stateOf(page)).turn).toBe(1);
  expect((await stateOf(page)).seed).not.toBe(before.seed);
  await question(page);
  await expect(page.locator("#hand button")).toHaveCount(10);
});

test("the score shows every round and the running one", async ({ page }) => {
  await page.goto(address(5));
  await playOn(page, (asked, state) => asked === "card" && state.round === 3 && state.turn === 4);
  const { history, totals } = await stateOf(page);
  await page.locator("#progress").click();
  const rows = await page.locator("#scoresDialog tbody tr").evaluateAll((all) => all.map((row) => [...row.querySelectorAll("td")].map((cell) => Number(cell.textContent))));
  expect(rows.slice(0, 2)).toEqual(history);
  expect(rows).toHaveLength(3);
  expect((await page.locator("#scoresDialog tfoot td").allTextContents()).map(Number)).toEqual(totals);
  // A tap beside the sheet closes it.
  await page.mouse.click(3, 3);
  await expect(page.locator("dialog")).toHaveCount(0);
});

test("the game waits behind an open sheet", async ({ page }) => {
  await page.goto(address(5).replace("speed=instant", "speed=fast"));
  await question(page);
  await page.locator("#hand button").nth(5).click();
  await page.locator("#settingsButton").click();
  await page.waitForTimeout(800);
  const before = await stateOf(page);
  await page.waitForTimeout(1500);
  expect(await stateOf(page)).toEqual(before);
  expect(before.turn).toBe(1);
  await page.locator("#settingsDialog .close").click();
  await question(page);
  expect((await stateOf(page)).turn).toBe(2);
});

test("keys N and S open their dialogs, Escape closes them", async ({ page }) => {
  await page.goto(address(5));
  await question(page);
  const before = await stateOf(page);
  await page.keyboard.press("s");
  await expect(page.locator("#settingsDialog")).toBeVisible();
  await page.keyboard.press("n");
  await expect(page.locator("dialog")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(page.locator("#newGameDialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  expect(await stateOf(page)).toEqual(before);
});
