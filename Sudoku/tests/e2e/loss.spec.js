// Losing in the Star Wars scheme: dying sparks and a failing hologram (PRD 3.4).
// Every other scheme only shakes and fades to grey (animation.spec.js).
import { test, expect } from "@playwright/test";
import { openGame, values } from "./helpers.js";
import { puzzleFor, threeMistakes, emptyIndices, dialog } from "./play-helpers.js";

test.use({ reducedMotion: "no-preference" });

const P = puzzleFor(12);
const embers = (page) => page.locator("#embers");
const board = (page) => page.locator("#board");
const lostTitle = (page) => page.locator("#dialog-title");

async function lose(page, scheme) {
  await openGame(page);
  if (scheme) await page.selectOption("#scheme", scheme);
  const vals = await values(page);
  await threeMistakes(page, P, vals);
  return emptyIndices(vals)[0];
}

test("Star Wars: sparks from the wrong cell, then the hologram fails, then grey and the popup", async ({ page }) => {
  const wrong = await lose(page);
  await expect(embers(page)).toHaveAttribute("data-fired", "1");
  const cr = await page.locator(".cell").nth(wrong).boundingBox();
  const origin = (await embers(page).getAttribute("data-origin")).split(",").map(Number);
  // the board is shaking while the origin is measured: allow for the shake
  expect(Math.abs(origin[0] - (cr.x + cr.width / 2))).toBeLessThanOrEqual(10);
  expect(Math.abs(origin[1] - (cr.y + cr.height / 2))).toBeLessThanOrEqual(1);
  await expect(board(page)).toHaveClass(/holo-fail/);
  await expect(page.locator(".app")).not.toHaveClass(/lost/);
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator(".app")).toHaveClass(/lost/);
  await expect(board(page)).not.toHaveClass(/holo-fail/);
  await expect(lostTitle(page)).toHaveText("You lost the game.", { timeout: 6000 });
  // the glow of the board stays off
  expect(await board(page).evaluate((e) => getComputedStyle(e).filter)).toBe("none");
  expect(await embers(page).evaluate((e) => getComputedStyle(e).pointerEvents)).toBe("none");
  await expect(embers(page)).toBeHidden({ timeout: 6000 });
});

test("Play Again stops the sparks and the board glows again", async ({ page }) => {
  await lose(page);
  await expect(lostTitle(page)).toHaveText("You lost the game.", { timeout: 8000 });
  await page.locator("#dialog-new").click();
  await expect(dialog(page)).toBeHidden();
  await expect(embers(page)).toBeHidden();
  expect(await board(page).evaluate((e) => getComputedStyle(e).filter)).toContain("drop-shadow");
});

test("a restored lost game shows no effect again", async ({ page }) => {
  await lose(page);
  await expect(lostTitle(page)).toHaveText("You lost the game.", { timeout: 8000 });
  await page.reload();
  await expect(lostTitle(page)).toHaveText("You lost the game.");
  await expect(embers(page)).toBeHidden();
  expect(await embers(page).getAttribute("data-fired")).toBeNull();
});

test("other schemes: no sparks, no hologram", async ({ page }) => {
  await lose(page, "sepia");
  await expect(page.locator(".app")).toHaveClass(/lost/);
  await expect(board(page)).not.toHaveClass(/holo-fail/);
  expect(await embers(page).getAttribute("data-fired")).toBeNull();
});

test("reduced motion: no sparks, no hologram", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await lose(page);
  await expect(lostTitle(page)).toHaveText("You lost the game.");
  await expect(board(page)).not.toHaveClass(/holo-fail/);
  expect(await embers(page).getAttribute("data-fired")).toBeNull();
});
