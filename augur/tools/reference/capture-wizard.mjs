// Captures reference screenshots of the Python web app (not part of the Augur tests).
// Start the app first, in the Wizard folder: .venv/Scripts/python -m web_app.main
// Then: node augur/tools/reference/capture-wizard.mjs
// Playwright is borrowed from Sudoku until augur has its own package.json (Phase 1).
// Games are random (the app has no seed option), so every run gives different cards.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../../Sudoku/package.json', import.meta.url));
const { chromium } = require('playwright');

const URL_APP = process.env.WIZARD_URL ?? 'http://localhost:8080';
const OUT = fileURLToPath(new URL('../../design/reference/web/', import.meta.url));
const SIZES = { ipad: { width: 1180, height: 820 }, fullhd: { width: 1920, height: 1080 } };
const THEMES = ['Navy', 'DarkGreen', 'Green'];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

async function open(size) {
  const context = await browser.newContext({ viewport: SIZES[size] });
  const page = await context.newPage();
  await page.goto(URL_APP);
  await page.locator('.hand-row .card-container').first().waitFor();
  return page;
}

async function shot(page, name) {
  await page.waitForTimeout(700); // dialog transitions, image loading
  await page.screenshot({ path: `${OUT}${name}.jpg`, type: 'jpeg', quality: 85 });
  console.log(name);
}

const visible = (page, selector) => page.locator(selector).last().isVisible();

async function setSettings(page, { theme, rounds }) {
  await page.locator('.settings-button').click();
  const dialog = page.locator('.settings-dialog').last();
  if (rounds) await dialog.locator('.q-radio', { hasText: new RegExp(`^${rounds}$`) }).click();
  if (theme) await dialog.locator('.q-radio', { hasText: new RegExp(`^${theme}$`) }).click();
  await dialog.locator('.settings-apply').click();
  await page.waitForTimeout(1200);
}

async function toggleLanguage(page) {
  await page.locator('.language-button').click();
  await page.waitForTimeout(2500); // the toast has to disappear
}

/** Everything that can only be opened while no modal dialog is showing. */
async function tour(page, prefix) {
  for (const theme of THEMES) {
    await setSettings(page, { theme });
    await shot(page, `${prefix}-table-${theme}`);
    await page.locator('.settings-button').click();
    await shot(page, `${prefix}-settings-${theme}`);
    await page.locator('.settings-dialog .settings-close').last().click();
    await page.waitForTimeout(600);
  }
  await setSettings(page, { theme: 'Navy' });
  await page.locator('.help-button').click();
  await shot(page, `${prefix}-help`);
  await page.locator('.help-dialog').last().evaluate((card) => {
    for (const el of [card, ...card.querySelectorAll('*')]) el.scrollTop = el.scrollHeight;
  });
  await shot(page, `${prefix}-help-end`);
  await page.locator('.help-dialog .help-close').last().click();
  await page.waitForTimeout(600);
  await page.locator('.history-button').click();
  await shot(page, `${prefix}-trick-history`);
  await page.locator('.trick-history-dialog button').last().click();
  await page.waitForTimeout(600);
}

/** Plays until `done(seen)` or the game ends, taking each kind of picture once. */
async function play(page, prefix, { rounds, withTour, done }) {
  const seen = new Set();
  const once = async (key, name = key) => {
    if (seen.has(key)) return;
    seen.add(key);
    await shot(page, `${prefix}-${name}`);
  };
  let roundsSet = !rounds;
  const deadline = Date.now() + 8 * 60_000;

  while (Date.now() < deadline) {
    if (done?.(seen)) return seen;
    await page.waitForTimeout(400);

    if (await visible(page, '.game-end-dialog')) {
      await once('game-end');
      return seen;
    }
    if (await visible(page, '.round-end-dialog')) {
      await once('round-end');
      await page.locator('.round-end-dialog button').last().click();
      await page.waitForTimeout(1500);
      continue;
    }
    if (await visible(page, '.bidding-dialog')) {
      const dialog = page.locator('.bidding-dialog').last();
      await once('bidding');
      if (/\b4(\.|th)/.test(await dialog.innerText()) && !seen.has('bidding-last')) {
        await dialog.locator('.bidding-select').click();
        await once('bidding-last');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
      }
      await dialog.locator('.bidding-submit').click();
      await page.waitForTimeout(1500);
      continue;
    }

    // Playable cards have a pointer cursor; it is only the human's turn if the status says so.
    const status = await page.locator('.status-message-label').innerText();
    if (!/Warten auf (deinen Zug|Dich)|Waiting for (you to play|You\b)/.test(status)) continue;
    const playable = page.locator('.hand-row .card-container[style*="cursor: pointer"]');
    if (!(await playable.count())) continue;

    if (!roundsSet) {
      await setSettings(page, { rounds });
      roundsSet = true;
    }
    const roundNo = Number((await page.getByText(/^(Runde|Round) \d+\/\d+$/).innerText()).match(/\d+/)[0]);
    const inTrick = await page.locator('.trick-cross .card-container').count();
    if (inTrick >= 2) await once('trick');
    // The trick history lists the current round, so it needs a few finished tricks to be worth seeing.
    const held = await page.locator('.hand-row .card-container').count();
    if (!rounds && roundNo >= 6 && roundNo - held >= 4 && !seen.has('history')) {
      await page.locator('.history-button').click();
      await once('history', 'trick-history');
      await page.locator('.trick-history-dialog button').last().click();
      await page.waitForTimeout(600);
    }
    if (roundNo >= 5) await once('large-hand', `table-round-${roundNo}`);
    if (withTour && roundNo === 2 && !seen.has('tour')) {
      seen.add('tour');
      await tour(page, prefix);
    }
    await playable.first().locator('.card-hover').click();
    await page.waitForTimeout(1200);
  }
  throw new Error(`${prefix}: no end after 8 minutes, status "${await page.locator('.status-message-label').innerText()}"`);
}

const only = process.argv[2]; // e.g. "ipad-de" or "long"

for (const size of Object.keys(SIZES)) {
  for (const lang of ['de', 'en']) {
    const prefix = `${size}-${lang}`;
    if (only && only !== prefix) continue;
    const page = await open(size);
    if (lang === 'en') await page.evaluate(() => document.querySelector('.language-button').click());
    await page.waitForTimeout(lang === 'en' ? 2500 : 0);
    // The app starts with the bidding dialog or a bot bidding, so nothing else is needed here.
    await play(page, prefix, { rounds: 3, withTour: true });
    await page.context().close();
  }
}

// A 10-round game for large hands and for the bid that the dealer rule locks.
if (!only || only === 'long') {
  const page = await open('ipad');
  await play(page, 'ipad-de-long', {
    done: (seen) => ['large-hand', 'bidding-last', 'history'].every((key) => seen.has(key)),
  });
  await page.context().close();
}

await browser.close();
