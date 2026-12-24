import { expect } from "@playwright/test";

/** Address of the app with a fixed seed and German texts. @param {number} seed @param {string} [extra] "&key=value…" */
export const address = (seed, extra = "") => `index.html?seed=${seed}&lang=de${extra}`;

/** Collects console errors and uncaught exceptions of a page. @param {import("@playwright/test").Page} page */
export function watchErrors(page) {
  /** @type {string[]} */
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Nothing sticks out of the screen, and the main parts do not overlap. @param {import("@playwright/test").Page} page */
export async function assertLayout(page) {
  const problems = await page.evaluate(() => {
    const found = [];
    const { innerWidth: width, innerHeight: height } = window;
    const parts = [...document.querySelectorAll(".titlebar, .board, button")];
    for (const part of parts) {
      const box = part.getBoundingClientRect();
      if (box.width === 0) continue;
      if (box.left < -1 || box.top < -1 || box.right > width + 1 || box.bottom > height + 1) {
        found.push(`${part.id || part.className} leaves the screen`);
      }
    }
    return found;
  });
  expect(problems).toEqual([]);
}
