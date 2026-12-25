import { test, expect } from "@playwright/test";
import { address, assertLayout, playOn, question, stateOf, watchErrors } from "./helpers.js";

/** @param {number} seed @param {string} speed */
const paced = (seed, speed) => address(seed).replace("speed=instant", `speed=${speed}`);

/** The table shows exactly the state, and nothing is left of an animation. */
async function assertTable(page) {
  const { rows, hands } = await stateOf(page);
  const shown = await page.evaluate(() => ({
    rows: [...document.querySelectorAll(".row")].map((row) => [...row.querySelectorAll(".card")].map((card) => Number(card.dataset.card))),
    hand: [...document.querySelectorAll("#hand button")].map((card) => Number(card.dataset.card)),
    left: document.querySelectorAll("#flights > *, .gone, .moving, .goal, .alarm, .target, .danger").length,
  }));
  expect(shown).toEqual({ rows, hand: hands[0], left: 0 });
}

test("the cards fly to their rows one after the other, the lowest first", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(paced(5, "fast"));
  await question(page);
  await page.evaluate(() => {
    globalThis.flown = [];
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes) {
        for (const node of addedNodes) if (node.classList.contains("flight")) globalThis.flown.push(Number(node.dataset.card));
      }
    }).observe(document.querySelector("#flights"), { childList: true });
  });
  await page.locator("#hand button").nth(5).click();
  await expect(page.locator(".order")).toHaveCount(4);
  const order = (await stateOf(page)).played.map((play) => play.card);
  await question(page);
  expect((await page.evaluate(() => globalThis.flown)).filter((card) => order.includes(card))).toEqual(order);
  await assertTable(page);
  expect(errors).toEqual([]);
});

test("a row that is taken flies to the player, with its stings", async ({ page }) => {
  await page.goto(paced(5, "slow"));
  await question(page);
  await page.locator("#hand button").first().click();
  expect(await question(page)).toBe("row");
  const { rows } = await stateOf(page);
  await page.locator("button.row").nth(1).click();
  await expect(page.locator(".gain")).toHaveText("+1");
  await expect(page.locator(`#flights .flight[data-card="${rows[1][0]}"]`)).toHaveCount(1);
  await expect(page.locator("#status")).toHaveText("Du nimmst Reihe 2: +1");
  await expect(page.locator("#me")).toContainText("Nest 1");
});

test("a tap on the table skips the rest of the turn", async ({ page }) => {
  await page.goto(paced(5, "slow"));
  await question(page);
  await page.locator("#hand button").nth(5).click();
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => document.querySelector("#app").dataset.ask)).toBe("");
  const start = Date.now();
  await page.locator("#rows").click({ position: { x: 5, y: 5 } });
  expect(await question(page)).toBe("card");
  // Without the skip the rest takes more than six seconds.
  expect(Date.now() - start).toBeLessThan(2500);
  expect((await stateOf(page)).turn).toBe(2);
  await assertTable(page);
  // The next turn is shown again.
  await page.waitForTimeout(500);
  await page.locator("#hand button").last().click();
  await expect(page.locator("#flights .flight").first()).toBeAttached({ timeout: 15000 });
});

test("skipping stops where the player has to choose a row", async ({ page }) => {
  await page.goto(paced(5, "slow"));
  await question(page);
  await page.locator("#hand button").first().click();
  await page.waitForTimeout(600);
  await page.locator("#rows").click({ position: { x: 5, y: 5 } });
  expect(await question(page)).toBe("row");
  await page.waitForTimeout(500);
  expect((await stateOf(page)).phase).toBe("CHOOSE_ROW");
});

test("the tap that plays a card, or a double tap, skips nothing", async ({ page }) => {
  await page.goto(paced(5, "slow"));
  await question(page);
  await page.locator("#hand button").nth(5).dblclick();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => document.querySelector("#app").dataset.ask)).toBe("");
  expect((await stateOf(page)).turn).toBe(1);
});

test("quick tapping on the hand plays one card and skips nothing", async ({ page }) => {
  await page.goto(paced(5, "fast"));
  await question(page);
  const box = await page.locator("#hand button").nth(7).boundingBox();
  // Not in the middle of the card: there lies a card also when the hand has moved by half a card.
  const tap = () => page.mouse.click(box.x + box.width / 4, box.y + box.height / 2);
  const start = Date.now();
  // Goes on well into the next turn.
  let asked = 0;
  while (asked < 5 && Date.now() - start < 30000) {
    await tap();
    await page.waitForTimeout(120);
    if (await page.evaluate(() => document.querySelector("#app").dataset.ask)) asked++;
  }
  expect(asked).toBe(5);
  expect(Date.now() - start, "the turn is shown in full").toBeGreaterThan(2000);
  const { turn, hands } = await stateOf(page);
  expect(turn).toBe(2);
  expect(hands[0]).toHaveLength(9);
  // After a short rest a tap counts again.
  await page.waitForTimeout(600);
  await question(page);
  expect((await stateOf(page)).hands[0]).toHaveLength(9);
  await tap();
  await expect.poll(async () => (await stateOf(page)).hands[0].length).toBe(8);
});

test("quick tapping on the rows skips, but chooses no row", async ({ page }) => {
  await page.goto(paced(5, "slow"));
  await question(page);
  const box = await page.locator(".row").nth(1).boundingBox();
  await page.locator("#hand button").first().click();
  await page.waitForTimeout(600);
  for (let i = 0; i < 10; i++) {
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
    await page.waitForTimeout(120);
  }
  expect(await question(page)).toBe("row");
  expect((await stateOf(page)).phase).toBe("CHOOSE_ROW");
  await page.waitForTimeout(600);
  await page.locator("button.row").nth(1).click();
  await expect(page.locator("#me")).toContainText("Nest 1");
});

test("turning the device during an animation leaves a correct table", async ({ page }) => {
  await page.goto(paced(5, "fast"));
  await question(page);
  const { width, height } = page.viewportSize();
  await page.locator("#hand button").nth(5).click();
  await expect(page.locator("#flights .flight").first()).toBeAttached();
  await page.setViewportSize({ width: height, height: width });
  await question(page);
  await assertTable(page);
  await page.setViewportSize({ width, height });
  await assertLayout(page);
});

test("with reduced motion nothing moves, but every step is shown", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(paced(5, "fast"));
  await question(page);
  await page.locator("#hand button").nth(5).click();
  await expect(page.locator("#flights .flight").first()).toBeAttached();
  const moves = await page.evaluate(() => {
    const [animation] = document.querySelector("#flights .flight").getAnimations();
    return new Set(animation.effect.getKeyframes().map((frame) => frame.transform)).size;
  });
  expect(moves).toBe(1);
  await question(page);
  await assertTable(page);
});

test("a round at full pace ends with a table that fits the state", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto(paced(9, "fast"));
  await playOn(page, (asked, state) => asked === "round" || state.turn === 4);
  await assertTable(page);
});
