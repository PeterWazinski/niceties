import { test, expect } from "@playwright/test";
import { address, playOn, question, stateOf, watchErrors } from "./helpers.js";

test("a whole game can be played with taps", async ({ page }) => {
  test.setTimeout(180000);
  const errors = watchErrors(page);
  await page.goto(address(3));
  let rounds = 0;
  await playOn(page, (asked, state) => {
    if (asked === "round") rounds = state.history.length;
    return asked === "game";
  });
  const { totals, history } = await stateOf(page);
  expect(history.length).toBe(rounds);
  expect(Math.max(...totals)).toBeGreaterThanOrEqual(66);
  const shown = await page.locator("#gameDialog tbody tr td:last-child").allTextContents();
  expect(shown.map(Number)).toEqual([...totals].sort((a, b) => a - b));
  await expect(page.locator("#gameDialog tbody tr").first().locator("td").first()).toHaveText("1.");
  await page.locator("#gameDialog button").click();
  await expect.poll(async () => (await stateOf(page)).totals).toEqual([0, 0, 0, 0]);
  await question(page);
  expect(errors).toEqual([]);
});

test("a tap plays one card, and taps count only when a card is asked for", async ({ page }) => {
  await page.goto("index.html?seed=3&lang=de");
  await question(page);
  const card = Number(await page.locator("#hand button").nth(4).getAttribute("data-card"));
  await page.locator("#hand button").nth(4).click();
  // The cards are revealed; a further tap changes nothing.
  await expect(page.locator("#status")).not.toHaveText("Wähle eine Karte");
  await page.locator("#hand button").first().click({ force: true });
  const { played, hands } = await stateOf(page);
  expect(played.find((play) => play.player === 0).card).toBe(card);
  expect(hands[0]).toHaveLength(9);
  await question(page);
  expect((await stateOf(page)).hands[0]).toHaveLength(9);
});

test("the table shows what the state says", async ({ page }) => {
  await page.goto(address(8));
  for (let turn = 2; turn <= 10; turn += 4) {
    await playOn(page, (asked, state) => asked === "card" && state.turn === turn);
    const { rows, hands } = await stateOf(page);
    const shown = await page.evaluate(() => [...document.querySelectorAll(".row")]
      .map((row) => [...row.querySelectorAll(".card")].map((card) => Number(card.dataset.card))));
    expect(shown).toEqual(rows);
    const hand = await page.locator("#hand button").evaluateAll((cards) => cards.map((card) => Number(card.dataset.card)));
    expect(hand).toEqual(hands[0]);
    const wasps = (n) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
    const stings = await page.locator(".comb").evaluateAll((combs) => combs.map((comb) => Number(comb.dataset.stings)));
    expect(stings).toEqual(rows.map((row) => row.reduce((sum, card) => sum + wasps(card), 0)));
  }
});

test("a bot can play for the human (auto)", async ({ page }) => {
  await page.goto(address(4, "&auto"));
  await expect(page.locator("#gameDialog")).toBeVisible({ timeout: 50000 });
});
