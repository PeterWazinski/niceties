import { expect } from "@playwright/test";

/** Address of the app with a fixed seed, German texts and no pauses. @param {number} seed @param {string} [extra] "&key=value…" */
export const address = (seed, extra = "") => `index.html?seed=${seed}&lang=de&speed=instant${extra}`;

/** @param {import("@playwright/test").Page} page */
export const stateOf = (page) => page.evaluate(() => globalThis.wespen.state);

/** Collects console errors and uncaught exceptions of a page. @param {import("@playwright/test").Page} page */
export function watchErrors(page) {
  /** @type {string[]} */
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/**
 * Waits until the human is asked for something: "card", "row", "round" or "game". The bots think at the same time;
 * unless `bots` is false, their cards lie on the table too, so that the state does not change any more.
 */
export async function question(page, { bots = true } = {}) {
  const handle = await page.waitForFunction((wait) => {
    if (document.querySelector("#roundDialog")) return "round";
    if (document.querySelector("#gameDialog")) return "game";
    const asked = document.querySelector("#app").dataset.ask;
    if (asked === "card" && wait && globalThis.wespen?.state.chosen.slice(1).includes(null)) return false;
    return asked || false;
  }, bots);
  return handle.jsonValue();
}

/**
 * Plays with taps until `until` returns true at a question.
 * @param {import("@playwright/test").Page} page
 * @param {(asked: string, state: any) => boolean} until
 * @param {{ card?: "first" | "last" }} [options] which card of the hand to play
 */
export async function playOn(page, until, { card = "first" } = {}) {
  for (;;) {
    const asked = await question(page);
    if (until(asked, await stateOf(page))) return;
    if (asked === "game") throw new Error("the game is over");
    if (asked === "round") await page.locator("#roundDialog button").click();
    else if (asked === "row") await page.locator("button.row").first().click();
    else await page.locator("#hand button")[card]().click();
  }
}

/** Opens the settings, does something there and closes them. @param {(sheet: import("@playwright/test").Locator) => Promise<void>} change */
export async function inSettings(page, change) {
  await page.locator("#settingsButton").click();
  const sheet = page.locator("#settingsDialog");
  await change(sheet);
  await page.locator("#settingsDialog .close").click();
  await expect(page.locator("dialog")).toHaveCount(0);
}

/**
 * Nothing leaves the screen or scrolls, nothing covers anything else, tap targets have at least 44 px
 * and texts at least 11 px (PRD 5.4).
 * @param {import("@playwright/test").Page} page
 */
export async function assertLayout(page) {
  const problems = await page.evaluate(() => {
    const visible = (element) => element.getClientRects().length > 0 && element.getBoundingClientRect().width > 1;
    const parts = [".titlebar h1", "#progress", "nav button", ".seat", ".row", ".comb", ".head", "#scores", "#status", "#me", "#hand button"]
      .flatMap((selector) => [...document.querySelectorAll(selector)].filter(visible)
        .map((element, i) => ({ name: `${selector} ${i}`, element, box: element.getBoundingClientRect() })));
    const found = [];
    for (const [i, a] of parts.entries()) {
      if (a.box.left < -0.5 || a.box.top < -0.5 || a.box.right > innerWidth + 0.5 || a.box.bottom > innerHeight + 0.5) {
        found.push(`${a.name} leaves the screen`);
      }
      // The number of the order sticks out of a card on purpose.
      if (!a.element.querySelector(".order") && a.element.scrollWidth > a.element.clientWidth + 1 && a.element.clientWidth) found.push(`${a.name} is cut off`);
      if (a.element.tagName === "BUTTON" && (a.box.width < 44 || a.box.height < 44)) found.push(`${a.name} is too small to tap`);
      for (const b of parts.slice(i + 1)) {
        const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (x > 0.5 && y > 0.5) found.push(`${a.name} covers ${b.name}`);
      }
    }
    for (const element of document.querySelectorAll("#app *")) {
      const text = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
      if (text && visible(element) && parseFloat(getComputedStyle(element).fontSize) < 11) found.push(`small text: ${element.textContent}`);
    }
    // The cards of a row lie side by side inside their row.
    for (const row of document.querySelectorAll(".row")) {
      const box = row.getBoundingClientRect();
      for (const card of row.children) {
        const inner = card.getBoundingClientRect();
        if (inner.right > box.right || inner.bottom > box.bottom) found.push("a card sticks out of its row");
      }
    }
    if (document.querySelectorAll("#hand button").length === 10) {
      const lines = new Set([...document.querySelectorAll("#hand button")].map((b) => Math.round(b.getBoundingClientRect().top)));
      if (lines.size > 2) found.push(`the hand has ${lines.size} lines`);
    }
    if (document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth) found.push("the page scrolls");
    return found;
  });
  expect(problems).toEqual([]);
}
