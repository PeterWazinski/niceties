import { test, expect } from "@playwright/test";
import { apply, createGame, waitingFor } from "../../js/state.js";
import { playOn, question, stateOf, watchErrors } from "./helpers.js";

const OPEN = "index.html?test&lang=de&speed=instant";
const step = (state) => {
  const [player] = waitingFor(state);
  if (player === undefined) return apply(state, { type: "next" });
  if (state.phase === "CHOOSE_ROW") return apply(state, { type: "chooseRow", player, row: 1 });
  return apply(state, { type: "choose", player, card: state.hands[player][0] });
};
/** Plays a game without the page until `until` is true. */
function gameAt(until, seed = 5) {
  let state = createGame(seed);
  do state = step(state); while (!until(state));
  return state;
}
async function openWith(page, game) {
  await page.goto("tools/card-sheet.html");
  await page.evaluate((json) => localStorage.setItem("wespen.game", json), typeof game === "string" ? game : JSON.stringify(game));
  await page.goto(OPEN);
}

test("a game goes on after a reload", async ({ page }) => {
  await page.goto(OPEN);
  await playOn(page, (asked, state) => asked === "card" && state.turn === 4);
  const before = await stateOf(page);
  await page.goto(OPEN);
  await expect(page.locator("#resumeDialog p")).toHaveText("Ein Spiel läuft: Durchgang 1, Runde 4 von 10.");
  await page.locator("#resumeDialog button").first().click();
  await question(page);
  const { hands, rows, totals, seed } = await stateOf(page);
  expect({ hands, rows, totals, seed }).toEqual({ hands: before.hands, rows: before.rows, totals: before.totals, seed: before.seed });
});

test("instead of going on, a new game can be started", async ({ page }) => {
  const game = gameAt((state) => state.round === 2 && state.phase === "CHOOSE");
  await openWith(page, game);
  await page.locator("#resumeDialog button.second").click();
  await question(page);
  const state = await stateOf(page);
  expect(state.round).toBe(1);
  expect(state.seed).not.toBe(game.seed);
});

test("nothing is asked if the player has not played yet, and the cards stay the same", async ({ page }) => {
  await page.goto(OPEN);
  await question(page);
  const { hands } = await stateOf(page);
  await page.goto(OPEN);
  await question(page);
  await expect(page.locator("dialog")).toHaveCount(0);
  expect((await stateOf(page)).hands).toEqual(hands);
});

test("a card that was played stays played", async ({ page }) => {
  // The player has chosen, the bots have not: the choice cannot be taken back by a reload.
  const start = gameAt((state) => state.phase === "CHOOSE");
  const game = apply(start, { type: "choose", player: 0, card: start.hands[0][5] });
  await openWith(page, game);
  await page.locator("#resumeDialog button").first().click();
  await question(page);
  const state = await stateOf(page);
  expect(state.turn).toBe(2);
  expect(state.hands[0]).toEqual(start.hands[0].filter((card) => card !== start.hands[0][5]));
});

for (const [name, until, asked] of [
  ["in the middle of placing", (state) => state.phase === "PLACE" && state.queue.length === 2 && state.turn === 3, "card"],
  ["when a row has to be chosen", (state) => state.phase === "CHOOSE_ROW" && state.queue[0].player === 0, "row"],
  ["at the end of a round", (state) => state.phase === "ROUND_DONE", "round"],
]) {
  test(`the game goes on ${name}`, async ({ page }) => {
    const errors = watchErrors(page);
    const game = gameAt(until);
    await openWith(page, game);
    await page.locator("#resumeDialog button").first().click();
    const found = await question(page);
    // While placing the next question may also be for a row.
    if (asked === "card") expect(["card", "row"]).toContain(found);
    else expect(found).toBe(asked);
    await playOn(page, (_, state) => state.round === game.round + 1);
    expect((await stateOf(page)).history).toHaveLength(game.round);
    expect(errors).toEqual([]);
  });
}

test("a finished game is kept as a result and shown again", async ({ page }) => {
  let state = gameAt((s) => s.phase === "ROUND_DONE" && Math.max(...s.totals) >= 66);
  await openWith(page, state);
  await page.locator("#resumeDialog button").first().click();
  await page.locator("#roundDialog button").click();
  await expect(page.locator("#gameDialog")).toBeVisible();
  const results = await page.evaluate(() => JSON.parse(localStorage.getItem("wespen.results")));
  expect(results).toHaveLength(1);
  expect(results[0].totals).toEqual(state.totals);
  await page.goto(OPEN);
  await expect(page.locator("#gameDialog")).toBeVisible();
  await page.locator("#gameDialog button").click();
  await question(page);
  expect((await stateOf(page)).history).toEqual([]);
});

test("broken data in the storage gives a new game", async ({ page }) => {
  const errors = watchErrors(page);
  for (const broken of ["{", "null", '{"version":1}', JSON.stringify({ ...gameAt((s) => s.phase === "CHOOSE"), hands: [] })]) {
    await openWith(page, broken);
    await question(page);
    await expect(page.locator("#hand button")).toHaveCount(10);
  }
  expect(errors).toEqual([]);
});

test("the game works without a storage", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("blocked"); } }));
  await page.goto(OPEN);
  await playOn(page, (asked, state) => asked === "card" && state.turn === 3);
  await page.locator("#settingsButton").click();
  await page.locator("#settingsDialog").getByText("Leicht").click();
  await expect(page.locator("#settingsDialog").getByLabel("Leicht")).toBeChecked();
});
