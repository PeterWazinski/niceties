/**
 * Draws the app icons into icons/ with Playwright's Chromium: `node tools/make-icons.mjs`.
 * Placeholder motif: the first letter of the title on the theme colours. Replace svg() by the app's own motif.
 */
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const LETTER = "6 Wespen sind zu viel".charAt(0).toUpperCase();

/** @param {number} zoom share of the icon the motif fills; maskable icons need a wider margin */
const svg = (zoom) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="100%" height="100%">
  <rect x="-100" y="-100" width="200" height="200" fill="#0a2846"/>
  <g transform="scale(${zoom})">
    <circle r="78" fill="none" stroke="#d9b45a" stroke-width="8"/>
    <text y="34" text-anchor="middle" font-family="Georgia, serif" font-size="100" font-weight="700" fill="#eac55f">${LETTER}</text>
  </g></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, zoom] of /** @type {const} */ ([
  ["icon-192", 192, 1], ["icon-512", 512, 1], ["icon-maskable-512", 512, 0.8], ["apple-touch-icon", 180, 0.92],
])) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;width:${size}px;height:${size}px}svg{display:block}</style>${svg(zoom)}`);
  await page.screenshot({ path: fileURLToPath(new URL(`../icons/${name}.png`, import.meta.url)) });
}
await browser.close();
