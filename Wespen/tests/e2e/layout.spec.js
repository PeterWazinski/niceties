import { test, expect } from "@playwright/test";
import { TEXTS } from "../../js/i18n.js";
import { address, assertLayout, inSettings, playOn, question, stateOf } from "./helpers.js";

/** Further sizes of the same kind of device (implementation.md, "Testumgebung"). */
const MORE = {
  "iphone": [{ width: 390, height: 844 }, { width: 430, height: 932 }],
  "iphone-landscape": [{ width: 844, height: 390 }, { width: 932, height: 430 }],
  "ipad-portrait": [{ width: 820, height: 1180 }, { width: 1024, height: 1366 }],
  "ipad-landscape": [{ width: 1180, height: 820 }, { width: 1366, height: 1024 }],
  "desktop": [{ width: 1920, height: 1080 }, { width: 1024, height: 700 }],
};

/** Checks the page as it is in every size of the device. */
async function inAllSizes(page, name) {
  const own = page.viewportSize();
  for (const size of [own, ...MORE[name]]) {
    await page.setViewportSize(size);
    await test.step(`${size.width} × ${size.height}`, () => assertLayout(page));
  }
  await page.setViewportSize(own);
}

test("ten cards in the hand fit on the screen", async ({ page }, { project }) => {
  await page.goto(address(5));
  await question(page);
  await inAllSizes(page, project.name);
  await inSettings(page, (sheet) => sheet.getByText("English").click());
  await inAllSizes(page, project.name);
});

test("a full row fits and is marked", async ({ page }, { project }) => {
  await page.goto(address(5));
  await playOn(page, (asked, state) => asked === "card" && state.rows.some((row) => row.length === 5));
  const { rows } = await stateOf(page);
  const full = rows.findIndex((row) => row.length === 5);
  await expect(page.locator(".row").nth(full)).toHaveClass(/full/);
  await expect(page.locator(".row").nth(full).locator(".card")).toHaveCount(5);
  await inAllSizes(page, project.name);
});

test("a card that is too low lets the player choose a row", async ({ page }, { project }) => {
  await page.goto(address(5));
  await playOn(page, (asked) => asked === "row");
  const before = await stateOf(page);
  const low = before.queue[0].card;
  await expect(page.locator("#status")).toHaveText("Zu niedrig: Reihe wählen");
  await expect(page.locator("button.row")).toHaveCount(4);
  await expect(page.locator("#hand .own")).toHaveAttribute("data-card", String(low));
  await expect(page.locator("#hand .dim")).toHaveCount(before.hands[0].length);
  await inAllSizes(page, project.name);

  await page.locator("button.row").nth(2).click();
  await question(page);
  const after = await stateOf(page);
  expect(after.nests[0]).toEqual([...before.nests[0], ...before.rows[2]]);
  await expect(page.locator(".row").nth(2)).toHaveAttribute("data-row", "2");
  expect(after.rows.flat()).toContain(low);
});

test("the installed app keeps clear of the status bar", async ({ page }, { project }) => {
  test.info().annotations.push({ type: "note", description: "the inset of iPadOS cannot be emulated and is set by hand" });
  await page.goto(address(5));
  await question(page);
  const ipad = project.name.startsWith("ipad");
  // iPad: status bar of 24 px and the 25 px of Augur; iPhone: 47 px at the top in portrait, none in landscape.
  const [safe, gap] = ipad ? [24, 25] : project.name === "iphone" ? [47, 0] : [0, 0];
  await page.evaluate(([top, extra]) => {
    document.documentElement.style.setProperty("--safe-top", `${top}px`);
    document.documentElement.style.setProperty("--top-gap", `${extra}px`);
  }, [safe, gap]);
  const app = ipad ? MORE[project.name][0] : project.name === "iphone" ? { width: 390, height: 844 } : page.viewportSize();
  await page.setViewportSize(app);
  await assertLayout(page);
  const top = await page.evaluate(() => Math.min(...[...document.querySelectorAll(".titlebar > *")]
    .filter((e) => e.getBoundingClientRect().width > 1).map((e) => e.getBoundingClientRect().top)));
  expect(top).toBeGreaterThanOrEqual(safe + gap);
});

test("the longest status texts fit beside high scores", async ({ page }, { project }) => {
  await page.goto(address(5));
  await question(page);
  const values = { name: "Bot 3", card: 104, row: 4, n: 27, of: 10 };
  const fill = (text, extra = {}) => text.replace(/\{(\w+)\}/g, (_, name) => String({ ...values, ...extra }[name]));
  for (const texts of [TEXTS.de, TEXTS.en]) {
    const own = [fill(texts.nest, { n: 88 }), fill(texts.total, { n: 65 })];
    for (const key of ["chooseCard", "chooseRow", "revealed", "placing", "takes", "youTake", "botsThink", "botChooses"]) {
      await page.evaluate(([status, [nest, total]]) => {
        document.querySelector("#status").textContent = status;
        const spans = document.querySelectorAll("#me span, .seat:last-child .facts span");
        spans.forEach((span, i) => (span.textContent = i % 2 ? total : nest));
      }, [fill(texts[key]), own]);
      await test.step(key, () => inAllSizes(page, project.name));
    }
  }
});

test("nest and total of all players are on the screen in every layout", async ({ page }) => {
  await page.goto(address(5));
  await playOn(page, (asked, state) => asked === "card" && state.nests[0].length > 0 && state.round === 2);
  const { nests, totals } = await stateOf(page);
  const wasps = (n) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
  const nest = (player) => nests[player].reduce((sum, card) => sum + wasps(card), 0);
  for (const [player, place] of ["#me", ...[1, 2, 3].map((n) => `.seat[data-player="${n}"]`)].entries()) {
    await expect(page.locator(place).getByText(`Nest ${nest(player)}`, { exact: true })).toBeVisible();
    await expect(page.locator(place).getByText(`Stand ${totals[player]}`, { exact: true })).toBeVisible();
  }
});

test("the sting counter is off at first; with it the cards keep their size and the table fits", async ({ page }, { project }) => {
  await page.goto(address(5));
  await playOn(page, (asked, state) => asked === "card" && state.rows.some((row) => row.length === 5));
  const box = () => page.locator(".row").first().boundingBox();
  const off = await box();
  await expect(page.locator(".comb:visible")).toHaveCount(0);
  const area = await page.locator("#rows").boundingBox();
  expect(Math.abs(off.x + off.width / 2 - (area.x + area.width / 2)), "the rows stand in the middle").toBeLessThan(2);
  await inSettings(page, (sheet) => sheet.getByRole("switch").click());
  await expect(page.locator(".comb:visible")).toHaveCount(4);
  expect(Math.abs((await box()).width - off.width)).toBeLessThan(1);
  await inAllSizes(page, project.name);
  await inSettings(page, (sheet) => sheet.getByText("English").click());
  await inAllSizes(page, project.name);
});

test("the sheets fit on the screen", async ({ page }) => {
  await page.goto(address(5));
  await playOn(page, (asked, state) => asked === "card" && state.round === 3);
  for (const [button, sheet] of [["#settingsButton", "#settingsDialog"], ["#progress", "#scoresDialog"], ["#rulesButton", "#rulesDialog"]]) {
    await page.locator(button).click();
    const { x, y, width, height } = await page.locator(sheet).boundingBox();
    const view = page.viewportSize();
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(view.width + 0.5);
    expect(y + height).toBeLessThanOrEqual(view.height + 0.5);
    expect(await page.locator(sheet).evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBeLessThanOrEqual(0);
    await page.locator(`${sheet} .close`).click();
  }
});
