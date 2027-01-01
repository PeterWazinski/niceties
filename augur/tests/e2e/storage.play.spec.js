import { test, expect } from "@playwright/test";
import { cardSvg } from "../../js/cardart.js";
import { isWizard } from "../../js/cards.js";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { createGame } from "../../js/state.js";
import { address, findGame, playOn, stateOf, watchErrors } from "./helpers.js";

/** The page as a user opens it again: without a seed. */
const AGAIN = "?level=beginner&speed=instant&lang=de";

async function reload(page) {
  await page.goto(AGAIN);
  await page.locator("#resumeDialog button", { hasText: "Fortsetzen" }).click();
}

test("a reload in the middle of a trick goes on there", async ({ page }) => {
  await page.goto(address(8, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "PLAY" && state.trick.length > 0 && state.tricks.length === 1);
  await page.locator("#hand button.playable").first().waitFor();
  const before = await stateOf(page);
  await reload(page);
  expect(await stateOf(page)).toEqual(before);
  await expect(page.locator("#trick .card")).toHaveCount(before.trick.length);
  await playOn(page, (state) => state.round === 4);
});

test("a reload after a round shows its result again", async ({ page }) => {
  await page.goto(address(8, "&rounds=3"));
  await playOn(page, (state) => state.phase === "ROUND_DONE");
  const before = await stateOf(page);
  await reload(page);
  await expect(page.locator("#roundDialog h2")).toHaveText("Ergebnis Runde 1");
  expect(await stateOf(page)).toEqual(before);
});

test("a finished game stays finished, is recorded once, and leads to a new one", async ({ page }) => {
  await page.goto(address(8, "&rounds=3"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  await page.goto(AGAIN);
  await expect(page.locator("#gameOverDialog")).toBeVisible();
  await expect(page.locator("#resumeDialog")).toHaveCount(0);
  const results = await page.evaluate(() => JSON.parse(localStorage.getItem("augur.results")));
  expect(results).toHaveLength(1);
  expect(results[0].rounds).toHaveLength(3);
  await page.locator("#gameOverDialog button").click();
  await expect(page.locator("#score tfoot td")).toHaveText(["Σ", "0", "0", "0", "0"]);
});

test("the question after a reload also offers a new game; settings are kept", async ({ page }) => {
  await page.goto(address(8, "&rounds=10"));
  await playOn(page, (state) => state.round === 2);
  await page.locator("#settingsButton").click();
  await page.locator("#set-rounds").selectOption("3");
  await page.locator("#set-theme").selectOption("darkgreen");
  await page.goto(AGAIN);
  await expect(page.locator("#resumeDialog")).toContainText("Runde 2 von 10");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "darkgreen");
  await page.locator("#resumeDialog button", { hasText: "Neues Spiel" }).click();
  await expect(page.locator("#round")).toHaveText("Runde 1 / 3");
  await expect(page.locator("#resumeDialog")).toHaveCount(0);
});

test("with a storage that throws the game still loads and runs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() {
      throw new DOMException("blocked", "SecurityError");
    },
  }));
  await page.goto(address(8, "&rounds=3"));
  await playOn(page, (state) => state.round === 2);
  expect(errors).toEqual([]);
});

test("switching the language changes the texts, the rules and the letters of wizards", async ({ page }) => {
  const { seed, state } = findGame((s) => s.phase === "BID" && s.bids[0] === null && s.hands[0].some(isWizard));
  const wizard = state.hands[0].find(isWizard);
  const picture = (lang) => "data:image/svg+xml," + encodeURIComponent(cardSvg(wizard, { lang }));
  await page.goto(address(seed, "&rounds=3"));
  await playOn(page, (s) => s.round === state.round && s.phase === "BID" && s.bids[0] === null);

  const image = page.locator(`#hand button[data-card="${wizard}"] > img`);
  const visible = () => page.locator("body").innerText();
  const german = ["Runde", "Deine Ansage", "Trumpf", "Angespielte Farbe", "Geber", "Anfänger"];
  for (const word of german) expect(await visible()).toContain(word);
  await expect(image).toHaveAttribute("src", picture("de"));

  await page.locator("#settingsButton").click();
  await page.locator("#set-language").selectOption("en");
  await page.keyboard.press("Escape");
  await expect(page.locator("#bidDialog h2")).toHaveText(`How many tricks will you take in round ${state.round}?`);
  for (const word of german) expect(await visible()).not.toContain(word);
  await expect(page.locator("#round")).toHaveText(`Round ${state.round} / 3`);
  await expect(page.locator("#helpButton")).toHaveAttribute("aria-label", "Rules");
  await expect(image).toHaveAttribute("src", picture("en"));

  await page.locator("#helpButton").click();
  await expect(page.locator("#helpDialog h3").first()).toHaveText("In this game");
  await expect(page.locator("#helpDialog")).toContainText("Following suit");
  await expect(page.locator("#helpDialog")).not.toContainText("Bedienen");
});

test("after a tie everybody with the highest score is named as winner", async ({ page }) => {
  for (const [totals, headline] of [
    [[220, 70, 40, 220], "Gleichstand: Du und Bot 3 gewinnen."],
    [[10, 90, 90, 90], "Gleichstand: Bot 1, Bot 2 und Bot 3 gewinnen."],
    [[90, 10, 20, 30], "Du hast gewonnen!"],
    [[10, 20, 90, 30], "Bot 2 gewinnt."],
  ]) {
    const finished = { ...createGame(DEFAULT_SETTINGS, 1), phase: "GAME_OVER", totals };
    await page.goto(AGAIN);
    // Only once the game waits for the human does it stop saving over the prepared one.
    await expect(page.locator("#bidDialog").or(page.locator("#gameOverDialog"))).toBeVisible();
    await page.evaluate((state) => localStorage.setItem("augur.game", JSON.stringify(state)), finished);
    await page.reload();
    await expect(page.locator("#gameOverDialog p")).toHaveText(headline);
  }
});
