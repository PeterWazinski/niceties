import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { address, assertLayout, findGame, playOn, stateOf, watchErrors } from "./helpers.js";

// Runs in every project: the bid window, the trump display, the title bar and the end of a game (PRD 3.4–5.1).

/** The layouts of PRD 5.2, as the style sheet tells them apart. */
const layout = (page) => page.evaluate(() => {
  const phone = matchMedia("(orientation: landscape) and (max-height: 500px), (orientation: portrait) and (max-width: 699px)").matches;
  return { phone, index: phone || matchMedia("(orientation: portrait)").matches };
});

const awaitingBid = (round) => (state) => state.round === round && state.phase === "BID" && state.bids[0] === null;

/** The bid window lies on the table, close to its edge on phones, and shows all of itself. */
async function expectBidWindow(page) {
  const { phone } = await layout(page);
  const window = await page.locator("#bidDialog").boundingBox();
  const table = await page.locator(".table").boundingBox();
  const edge = phone ? 8 : 25.5;
  expect(window.x - table.x).toBeLessThanOrEqual(Math.max(edge, (table.width - window.width) / 2 + 1));
  expect(window.x).toBeGreaterThanOrEqual(table.x);
  expect(window.y).toBeGreaterThanOrEqual(table.y);
  expect(window.x + window.width).toBeLessThanOrEqual(table.x + table.width + .5);
  expect(window.y + window.height).toBeLessThanOrEqual(table.y + table.height + .5);
  if (phone) expect(window.width).toBeGreaterThanOrEqual(table.width - 9);
  const overflow = await page.locator("#bidDialog").evaluate((dialog) =>
    [dialog.scrollWidth - dialog.clientWidth, dialog.scrollHeight - dialog.clientHeight]);
  expect(overflow[0], "cut off at the side").toBeLessThanOrEqual(1);
  expect(overflow[1], "cut off at the bottom").toBeLessThanOrEqual(1);
  for (const choice of await page.locator("#bidDialog .choice").all()) {
    const box = await choice.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(43.5);
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  }
}

test("the bid window is large, places the players as at the table and fits also with 16 numbers", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watchErrors(page);
  await page.goto(address(5, "&rounds=15"));
  for (const round of [3, 15]) {
    await playOn(page, awaitingBid(round));
    await expect(page.locator("#bidDialog .choice")).toHaveCount(round + 1);
    await expectBidWindow(page);
    const box = async (player) => page.locator(`#bidDialog .bidder${player}`).boundingBox();
    const [me, left, top, right] = await Promise.all([0, 1, 2, 3].map(box));
    expect(top.y).toBeLessThan(me.y);
    expect(left.x + left.width).toBeLessThanOrEqual(top.x + 1);
    expect(right.x).toBeGreaterThanOrEqual(top.x + top.width - 1);
  }
  await assertLayout(page);
  expect(errors).toEqual([]);
});

test("the parts of the bid window are spread over its height", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, awaitingBid(2));
  const { above, below, free } = await page.locator("#bidDialog").evaluate((dialog) => {
    const window = dialog.getBoundingClientRect();
    const parts = [...dialog.children].map((part) => part.getBoundingClientRect());
    return {
      above: parts[0].top - window.top,
      below: window.bottom - parts.at(-1).bottom,
      free: window.height - parts.reduce((sum, part) => sum + part.height, 0),
    };
  });
  // No pile at the top with the rest of the window empty.
  expect(Math.abs(above - below)).toBeLessThanOrEqual(12);
  expect(below).toBeLessThanOrEqual(free / 2);
});

test("the bid window has no accessibility violations", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, awaitingBid(3));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id} – ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("the trump is the whole card in landscape and its large corner on phones and in portrait", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, awaitingBid(3));
  const { index } = await layout(page);
  const { trumpCard } = await stateOf(page);
  expect(trumpCard).not.toBeNull();
  await expect(page.locator("#trump .card")).toBeVisible({ visible: !index });
  await expect(page.locator("#trump .card-index")).toBeVisible({ visible: index });
  await expect(page.locator("#trump .card-index")).toHaveAttribute("aria-label",
    await page.locator("#trump .card").getAttribute("aria-label"));
  await expect(page.locator("#trump .card-index b")).toHaveText(/^([2-9]|10|[BDKAZN])$/);
});

test("forehead round: phones show the large corners of the open cards, elsewhere the cards", async ({ page }) => {
  await page.goto(address(5, "&rounds=3&headband=on"));
  await page.locator("#bidDialog .choice:not(:disabled)").first().waitFor();
  const { phone } = await layout(page);
  await expect(page.locator(".seat-card")).toHaveCount(3);
  for (const seatCard of await page.locator(".seat-card").all()) {
    await expect(seatCard.locator(".card")).toBeVisible({ visible: !phone });
    await expect(seatCard.locator(".card-index")).toBeVisible({ visible: phone });
  }
});

test("forehead round: the window leaves the bids at the seats free, also for the dealer", async ({ page }) => {
  for (const dealer of [false, true]) {
    const wanted = (s) => s.round === 1 && s.phase === "BID" && (s.dealer === 0) === dealer
      && (s.dealer + 1 + s.bids.filter((bid) => bid !== null).length) % 4 === 0
      && s.bids.some((bid) => bid !== null);
    const { seed } = findGame(wanted, { headband: true });
    await page.goto(address(seed, "&rounds=3&headband=on"));
    await playOn(page, wanted);
    const window = await page.locator("#bidDialog").boundingBox();
    for (const count of await page.locator(".seat:not(.seat-me) .count").all()) {
      const box = await count.boundingBox();
      const x = Math.min(window.x + window.width, box.x + box.width) - Math.max(window.x, box.x);
      const y = Math.min(window.y + window.height, box.y + box.height) - Math.max(window.y, box.y);
      expect(x > 1 && y > 1, `the window covers a bid (dealer: ${dealer})`).toBe(false);
    }
  }
});

test("new game has its own button next to the settings and asks first", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, awaitingBid(2));
  const settings = await page.locator("#settingsButton").boundingBox();
  const button = page.locator("#newGameButton");
  const box = await button.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(settings.x + settings.width);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await expect(button).toHaveAttribute("aria-label", "Neues Spiel");
  await button.click();
  await page.locator("#confirmDialog button", { hasText: "Weiterspielen" }).click();
  expect((await stateOf(page)).round).toBe(2);
  await button.click();
  await page.locator("#confirmDialog button.confirm").click();
  await expect.poll(async () => (await stateOf(page)).round).toBe(1);
  await page.locator("#settingsButton").click();
  await expect(page.locator("#settingsDialog button", { hasText: "Neues Spiel" })).toHaveCount(0);
});

test("the end of a game has a cup on each side of its title", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto(address(7, "&rounds=3"));
  await playOn(page, (state) => state.phase === "GAME_OVER");
  const cups = await page.locator("#gameOverDialogTitle").evaluate((title) => ["::before", "::after"].map((side) => {
    const style = getComputedStyle(title, side);
    return [parseFloat(style.width) > 0, (style.maskImage || style.webkitMaskImage).includes("cup.svg")];
  }));
  expect(cups).toEqual([[true, true], [true, true]]);
  await expect(page.locator("#gameOverDialog button")).toHaveText(["Neues Spiel"]);
});

test("the cards of the trick: large corners on phones, the whole cards elsewhere", async ({ page }) => {
  await page.goto(address(5, "&rounds=10"));
  await playOn(page, (state) => state.round === 3 && state.phase === "PLAY" && state.trick.length > 0);
  const { phone } = await layout(page);
  const { trick } = await stateOf(page);
  await expect(page.locator("#trick .card")).toHaveCount(trick.length);
  for (const slot of await page.locator("#trick .slot:has(.card)").all()) {
    await expect(slot.locator(".card")).toBeVisible({ visible: !phone });
    await expect(slot.locator(".card-index")).toBeVisible({ visible: phone });
    if (!phone) continue;
    await expect(slot.locator(".card-index")).toHaveAttribute("aria-label", await slot.locator(".card").getAttribute("aria-label"));
    const [outer, inner] = await Promise.all([slot.boundingBox(), slot.locator(".card-index").boundingBox()]);
    expect(Math.abs(inner.width - outer.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(inner.height - outer.height)).toBeLessThanOrEqual(1);
  }
});

test("the own cards: large corners side by side on phones, the pictures elsewhere", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto(address(5, "&rounds=15"));
  for (const round of [4, 15]) {
    await playOn(page, awaitingBid(round));
    const { phone } = await layout(page);
    const cards = page.locator("#hand button.card");
    await expect(cards).toHaveCount(round);
    await expect(cards.first().locator("> img")).toBeVisible({ visible: !phone });
    await expect(cards.first().locator(".card-index")).toBeVisible({ visible: phone });
    if (!phone) continue;
    const boxes = await cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect().toJSON()));
    for (const [i, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(page.viewportSize().width);
      expect(a.bottom).toBeLessThanOrEqual(page.viewportSize().height);
      for (const b of boxes.slice(i + 1)) {
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        expect(x > 1 && y > 1, `cards overlap in round ${round}`).toBe(false);
      }
    }
  }
});
