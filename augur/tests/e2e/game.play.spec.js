import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { suitOf } from "../../js/cards.js";
import { leadSuit, legalCards } from "../../js/rules.js";
import { address, findGame, playOn, stateOf, watchErrors } from "./helpers.js";

const humanBids = (state) => state.phase === "BID" && state.dealer === 0 && state.bids.filter((b) => b !== null).length === 3;

test("a game of 3 rounds played by hand, then a new one", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(address(2, "&rounds=3"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  await expect(page.locator("#gameOverDialog")).toContainText("Spielende");
  await expect(page.locator("#gameOverDialog tbody tr")).toHaveCount(4);
  expect((await stateOf(page)).history).toHaveLength(3);
  await page.locator("#gameOverDialog button").click();
  await expect(page.locator("#round")).toHaveText("Runde 1 / 3");
  await expect(page.locator("#score tfoot td")).toHaveText(["Σ", "0", "0", "0", "0"]);
  expect(errors).toEqual([]);
});

test("the dealer rule blocks one bid, without it every bid is free", async ({ page }) => {
  const allowedSum = (state) => state.bids.reduce((sum, bid) => sum + (bid ?? 0), 0) <= state.round;
  const { seed, state } = findGame((s) => humanBids(s) && allowedSum(s));
  const blocked = state.round - state.bids.reduce((sum, bid) => sum + (bid ?? 0), 0);
  await page.goto(address(seed, "&rounds=3"));
  await playOn(page, (s) => humanBids(s) && s.round === state.round);
  await expect(page.locator("#bidDialog .choice:disabled")).toHaveText(String(blocked));
  await expect(page.locator("#bidDialog")).toContainText("Geberregel");

  const free = findGame(humanBids, { dealerRule: false });
  await page.goto(address(free.seed, "&rounds=3&dealerRule=off"));
  await playOn(page, (s) => humanBids(s) && s.round === free.state.round);
  await expect(page.locator("#bidDialog .choice")).toHaveCount(free.state.round + 1);
  await expect(page.locator("#bidDialog .choice:disabled")).toHaveCount(0);
});

test("the bid window shows every player with the bid, and the sum so far (PRD 3.4)", async ({ page }) => {
  const { seed, state } = findGame(humanBids);
  await page.goto(address(seed, "&rounds=3"));
  await playOn(page, (s) => humanBids(s) && s.round === state.round);
  await expect(page.locator("#bidDialog h2")).toHaveText(`Wie viele Stiche machst du in Runde ${state.round}?`);
  await expect(page.locator("#bidDialog .bidder b")).toHaveText(state.bids.map((bid) => String(bid ?? "–")));
  const sum = state.bids.reduce((total, bid) => total + (bid ?? 0), 0);
  await expect(page.locator("#bidDialog .bids-so-far")).toHaveText(`Bisher angesagt: ${sum === 1 ? "1 Stich" : `${sum} Stiche`}`);
  await expect(page.locator("#bidDialog .bidder .dealer")).toHaveCount(1);
  await expect(page.locator(`#bidDialog .bidder${state.dealer} .dealer`)).toHaveCount(1);
  await expect(page.locator(".info")).not.toContainText("Ansagen");
});

test("forehead round: no list of bids; the dealer is told so in the window (PRD 3.6)", async ({ page }) => {
  for (const dealer of [true, false]) {
    /** The human's turn to bid in round 1: as the dealer the fourth, otherwise earlier. */
    const wanted = (s) => s.round === 1 && s.phase === "BID" && (s.dealer === 0) === dealer
      && (s.dealer + 1 + s.bids.filter((bid) => bid !== null).length) % 4 === 0;
    const { seed } = findGame(wanted, { headband: true });
    await page.goto(address(seed, "&rounds=3&headband=on"));
    await playOn(page, wanted);
    await expect(page.locator("#bidDialog h2")).toHaveText("Wie viele Stiche machst du?");
    await expect(page.locator("#bidDialog")).toContainText("Stirnrunde");
    await expect(page.locator("#bidDialog")).not.toContainText("Bisher angesagt");
    await expect(page.locator("#bidDialog .bid-table")).toHaveCount(0);
    const line = page.locator("#bidDialog p", { hasText: "sagst als" });
    if (dealer) await expect(line).toHaveText("Du bist der Geber und sagst als 4. an.");
    else await expect(line).toHaveCount(0);
  }
});

test("the human dealer chooses the trump after a wizard", async ({ page }) => {
  const { seed, state } = findGame((s) => s.phase === "CHOOSE_TRUMP" && s.dealer === 0, { rounds: 10 });
  await page.goto(address(seed, "&rounds=10"));
  await playOn(page, (s) => s.phase === "CHOOSE_TRUMP" && s.round === state.round);
  await page.locator("#trumpDialog .choice", { hasText: "Herz" }).click();
  await expect(page.locator("#trump .suit-name")).toHaveText("♥ Herz");
});

/** A position in which a wizard was led, a suit card followed and the human holds that suit and others. */
const afterWizard = (state) => {
  if (state.phase !== "PLAY" || (state.leader + state.trick.length) % 4 !== 0) return false;
  if (state.trick.length < 2 || state.trick[0].card < 52 || state.trick[0].card > 55) return false;
  const suit = state.trick.map((play) => suitOf(play.card)).find(Boolean);
  const hand = state.hands[0];
  return !!suit && hand.some((card) => suitOf(card) === suit) && hand.some((card) => suitOf(card) && suitOf(card) !== suit);
};

test("a card that does not follow suit cannot be played (next suit card after a wizard)", async ({ page }) => {
  const { seed, state } = findGame(afterWizard, { rounds: 10 });
  await page.goto(address(seed, "&rounds=10"));
  await playOn(page, (s) => s.round === state.round && s.tricks.length === state.tricks.length && afterWizard(s));
  const legal = legalCards(state, 0, state.settings);
  const illegal = state.hands[0].find((card) => !legal.includes(card));
  const button = page.locator(`#hand button[data-card="${illegal}"]`);
  await expect(button).toHaveClass(/dim/);
  await button.click({ force: true }); // aria-disabled, but a tap still reaches it
  await expect(page.locator("#toast")).toContainText("bedienen");
  expect((await stateOf(page)).hands[0]).toContain(illegal);
  expect(leadSuit(state.trick, state.settings)).not.toBeNull();
});

test("with the free rule every card may follow a led wizard", async ({ page }) => {
  const { seed, state } = findGame(afterWizard, { rounds: 10, wizardLead: "free" });
  await page.goto(address(seed, "&rounds=10&wizardLead=free"));
  await playOn(page, (s) => s.round === state.round && s.tricks.length === state.tricks.length && afterWizard(s));
  await expect(page.locator("#hand button.playable")).toHaveCount(state.hands[0].length);
});

test("settings: theme, language and speed at once, rules with the next game", async ({ page }) => {
  await page.goto(address(1));
  await page.locator("#settingsButton").click();
  await page.locator("#set-rounds").selectOption("15");
  await page.locator("#set-level").selectOption("intermediate");
  await page.locator("#set-dealerRule").selectOption("off");
  await page.locator("#set-wizardLead").selectOption("free");
  await page.locator("#set-speed").selectOption("fast");
  await page.locator("#set-theme").selectOption("darkgreen");
  await page.locator("#set-language").selectOption("en");
  await expect(page.locator("#settingsDialog h2")).toHaveText("Settings");
  await expect(page.locator("#set-rounds")).toHaveValue("15");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "darkgreen");
  await expect(page.locator("#round")).toHaveText("Round 1 / 10"); // the running game keeps its rules
  await page.locator("#settingsDialog header .icon").click();
  await page.locator("#newGameButton").click();
  await page.locator("#confirmDialog button", { hasText: "New game" }).click();
  await expect(page.locator("#round")).toHaveText("Round 1 / 15");
  const { settings } = await stateOf(page);
  expect(settings).toEqual({ rounds: 15, level: "intermediate", dealerRule: false, wizardLead: "free", headband: false });
});

test("shortcuts: N asks for a new game, S opens the settings, H the rules", async ({ page }) => {
  await page.goto(address(1));
  await page.locator("#bidDialog").waitFor();
  for (const [key, dialog] of [["n", "#confirmDialog"], ["s", "#settingsDialog"], ["h", "#helpDialog"]]) {
    await page.keyboard.press(key);
    await expect(page.locator(dialog)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(dialog)).toHaveCount(0);
  }
});

test("credits name every resource of LICENSES.md", async ({ page }) => {
  const licenses = readFileSync(new URL("../../assets/LICENSES.md", import.meta.url), "utf8");
  const resources = [...licenses.matchAll(/^## .*: (.+)$/gm)].map((match) => match[1].trim());
  expect(resources.length).toBeGreaterThan(0);
  await page.goto(address(1));
  await page.locator("#settingsButton").click();
  for (const resource of resources) await expect(page.locator(".credits")).toContainText(resource);
  await expect(page.locator('.credits a[href="https://www.me.uk/cards/"]')).toBeVisible();
});

test("the rules open in three ways, show the settings of the game and fit the screen", async ({ page }) => {
  await page.goto(address(1));
  await page.locator("#bidDialog").waitFor();
  const help = page.locator("#helpDialog");

  await page.locator("#helpButton").click();
  await expect(help.locator(".summary")).toContainText("Geberregel: an");
  await expect(help.locator("li.active")).toHaveCount(3);
  const box = await help.boundingBox();
  const size = page.viewportSize();
  expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width && box.y + box.height <= size.height).toBe(true);
  expect(await help.evaluate((dialog) => dialog.scrollHeight > dialog.clientHeight && dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
  await page.mouse.click(5, 5); // outside
  await expect(help).toHaveCount(0);

  await page.keyboard.press("h");
  await expect(help).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);

  await page.locator("#settingsButton").click();
  await page.locator('[aria-label="Regel erklären: Geberregel"]').click();
  await expect(help.locator("#rules-dealerRule")).toBeInViewport();
  await help.locator("button.icon").click();
  await page.locator("#set-dealerRule").selectOption("off");
  await page.locator("#settingsDialog header .icon").click();
  await page.locator("#newGameButton").click();
  await page.locator("#confirmDialog button", { hasText: "Neues Spiel" }).click();
  await page.locator("#helpButton").click();
  await expect(help.locator(".summary")).toContainText("Geberregel: aus");
});

test("no bot moves while the rules are open; settings open while a bot is thinking", async ({ page }) => {
  // With the human as dealer, the three bots bid first.
  const { seed } = findGame((state) => state.phase === "BID" && state.dealer === 0);
  await page.goto(`?seed=${seed}&level=expert&speed=fast&lang=de&rounds=3`);
  await expect(page.locator("#status")).toContainText("ist am Zug");
  await page.keyboard.press("h");
  const before = await stateOf(page);
  await page.waitForTimeout(1500);
  expect(await stateOf(page)).toEqual(before);
  await page.keyboard.press("Escape");
  await expect.poll(async () => JSON.stringify(await stateOf(page))).not.toBe(JSON.stringify(before));
  await page.locator("#settingsButton").click();
  await expect(page.locator("#settingsDialog")).toBeVisible();
});

test("trick history and the question before giving up a game", async ({ page }) => {
  await page.goto(address(3, "&rounds=3"));
  await playOn(page, (state) => state.round === 2 && state.phase === "PLAY" && state.tricks.length === 1);
  await page.locator("#historyButton").click();
  await expect(page.locator("#historyDialog .history li")).toHaveCount(1);
  await expect(page.locator("#historyDialog .history-trick .card")).toHaveCount(4);
  await page.locator("#historyDialog button.icon").click();
  await page.keyboard.press("n");
  await page.locator("#confirmDialog button", { hasText: "Weiterspielen" }).click();
  await expect(page.locator("#round")).toHaveText("Runde 2 / 3");
});

test("a new bot speed applies to the running game", async ({ page }) => {
  const { seed } = findGame((state) => state.phase === "BID" && state.dealer === 0);
  await page.goto(`?seed=${seed}&level=beginner&speed=slow&lang=de&rounds=3`);
  await page.locator("#settingsButton").click();
  await page.locator("#set-speed").selectOption("fast");
  const start = Date.now();
  await page.keyboard.press("Escape");
  // Three bots bid before the human: at most one slow pause is left, then two fast ones (6 s when slow).
  await expect(page.locator("#bidDialog")).toBeVisible();
  expect(Date.now() - start).toBeLessThan(4500);
});

test("the keyboard shortcuts are explained in the settings and on the buttons", async ({ page }) => {
  await page.goto(address(1, "&lang=de"));
  await expect(page.locator("#settingsButton")).toHaveAttribute("title", "Einstellungen (S)");
  await expect(page.locator("#helpButton")).toHaveAttribute("title", "Regeln (H)");
  await page.keyboard.press("s");
  await expect(page.locator("#settingsDialog")).toContainText("N neues Spiel · S Einstellungen · H Regeln");
});

test("forehead round: own card hidden, the others' cards open, turned over after the bids", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(address(5, "&rounds=3&headband=on"));
  const bid = page.locator("#bidDialog .choice:not(:disabled)").first();
  await bid.waitFor();
  await expect(page.locator("#hand .card.back")).toHaveCount(1);
  await expect(page.locator("#hand button")).toHaveCount(0);
  await expect(page.locator(".seat-card .card")).toHaveCount(3);
  await expect(page.locator("#bidDialog")).toContainText("Stirnrunde");
  // The own card is nowhere in the page while hidden.
  const own = (await stateOf(page)).hands[0][0];
  await expect(page.locator(`[data-card="${own}"]`)).toHaveCount(0);

  await playOn(page, (state) => state.phase === "PLAY");
  await expect(page.locator("#hand button.card")).toHaveCount(1);
  await expect(page.locator(`#hand [data-card="${own}"]`)).toHaveCount(1);
  await playOn(page, (state) => state.round === 2);
  await expect(page.locator(".seat-card")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("forehead round off: round 1 shows the own card and no open cards", async ({ page }) => {
  await page.goto(address(5, "&rounds=3"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  await expect(page.locator("#hand button.card")).toHaveCount(1);
  await expect(page.locator(".seat-card")).toHaveCount(0);
});

test("the forehead round is a setting that applies from the next game and shows in the rules", async ({ page }) => {
  await page.goto(address(5, "&rounds=3"));
  await page.locator("#settingsButton").click();
  await page.locator("#set-headband").selectOption("on");
  await page.locator("#settingsDialog header .icon").click();
  await page.locator("#newGameButton").click();
  await page.locator("#confirmDialog button", { hasText: "Neues Spiel" }).click();
  await page.waitForFunction(() => window.augur.state.settings.headband === true);
  // The new game is shuffled at random: the human, as dealer, may have to choose the trump first.
  const bid = page.locator("#bidDialog .choice:not(:disabled)").first();
  const trump = page.locator("#trumpDialog .choice").first();
  await expect(bid.or(trump)).toBeVisible();
  if (await trump.count()) await trump.click();
  await bid.waitFor();
  await expect(page.locator("#hand .card.back")).toHaveCount(1);
  await page.keyboard.press("h");
  await expect(page.locator("#helpDialog .summary")).toContainText("Stirnrunde: an");
});
