import { test, expect } from "@playwright/test";
import { address, assertLayout, playOn, stateOf, watchErrors } from "./helpers.js";

const boxes = (page) => page.locator("#seat0 .box");
const width = async (locator) => (await locator.boundingBox())?.width ?? 0;
const rowWidth = async (page) => {
  const all = await boxes(page).all();
  const first = await all[0].boundingBox();
  const last = await all[all.length - 1].boundingBox();
  return last.x + last.width - first.x;
};
const awaitingBid = (round) => (state) => state.round === round && state.phase === "BID" && state.bids[0] === null;

test("trick boxes keep their width up to round 10; round 15 is not wider and fits", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto(address(5, "&rounds=15"));
  await playOn(page, awaitingBid(1));
  const single = await width(boxes(page).first());
  await assertLayout(page);

  await playOn(page, awaitingBid(10));
  await expect(boxes(page)).toHaveCount(10);
  expect(await width(boxes(page).first())).toBeCloseTo(single, 0);
  const ten = await rowWidth(page);

  await playOn(page, awaitingBid(15));
  await expect(boxes(page)).toHaveCount(15);
  await expect(page.locator("#hand button")).toHaveCount(15);
  expect(await rowWidth(page)).toBeLessThanOrEqual(ten + 1);
  await assertLayout(page);
});

test("a whole game of bots ends, and table and boxes match the state", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(address(7, "&auto=1"));
  await expect(page.locator("#gameOverDialog")).toBeVisible({ timeout: 40000 });
  const state = await stateOf(page);
  expect(state.history).toHaveLength(10);
  await expect(page.locator("#score tfoot td")).toHaveText(["Σ", ...state.totals.map(String)]);
  await expect(page.locator("#score tbody tr")).toHaveCount(10);
  await expect(page.locator("#score tr.now")).toHaveCount(0);
  for (let player = 0; player < 4; player++) {
    await expect(page.locator(`#seat${player} .count`)).toHaveText(`${state.tricksWon[player]} / ${state.bids[player]}`);
    await expect(page.locator(`#seat${player} .box.taken`)).toHaveCount(state.tricksWon[player]);
  }
  expect(errors).toEqual([]);
});

test("the theme changes without loading the page again", async ({ page }) => {
  await page.goto(address(1));
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await background()).toBe("rgb(10, 40, 70)");
  await page.evaluate(() => (window.marker = true));
  await page.locator("#settingsButton").click();
  await page.locator("#set-theme").selectOption("darkgreen");
  expect(await background()).toBe("rgb(15, 38, 29)"); // #0F261D, PRD 5.7
  expect(await page.evaluate(() => window.marker)).toBe(true);
});

for (const theme of ["navy", "darkgreen"]) {
  test(`the table looks as approved (${theme})`, async ({ page }) => {
    await page.goto(address(11, `&rounds=10&theme=${theme}`));
    await playOn(page, (state) => state.round === 6 && state.phase === "PLAY" && state.tricks.length >= 2 && state.trick.length >= 1);
    await page.locator("#hand button.playable").first().waitFor();
    await expect(page).toHaveScreenshot(`table-${theme}.png`, { animations: "disabled", maxDiffPixelRatio: 0.001 });
  });
}

test("the result of a round leaves the last trick visible", async ({ page }) => {
  await page.goto(address(5, "&rounds=3"));
  await playOn(page, (state) => state.phase === "ROUND_DONE");
  const dialog = await page.locator("#roundDialog").boundingBox();
  const cards = page.locator("#trick .card");
  await expect(cards).toHaveCount(4);
  await expect.poll(async () => {
    const boxes = await Promise.all((await cards.all()).map((card) => card.boundingBox()));
    return boxes.filter((box) => box.y < dialog.y + dialog.height && box.x < dialog.x + dialog.width
      && box.x + box.width > dialog.x).length;
  }).toBe(0);
});

test("the forehead round looks as intended", async ({ page }) => {
  await page.goto(address(5, "&rounds=3&headband=on&theme=navy"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  await expect(page).toHaveScreenshot("headband-navy.png", { animations: "disabled", maxDiffPixelRatio: 0.001 });
});
