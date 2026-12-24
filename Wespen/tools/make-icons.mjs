/**
 * Draws the app icons into icons/ with Playwright's Chromium: `node tools/make-icons.mjs`
 * (`node tools/make-icons.mjs chrome` uses an installed Google Chrome instead).
 */
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { waspSvg } from "../js/wasp.js";

/** @param {number} zoom share of the icon the motif fills; maskable icons need a wider margin */
const svg = (zoom) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="100%" height="100%">
  <rect x="-100" y="-100" width="200" height="200" fill="#d3eaf3"/>
  <g transform="scale(${zoom})">
    <path d="M0-88L76-44V44L0 88L-76 44V-44Z" fill="#fff"/>
    ${waspSvg("scale(1.45)")}
  </g></svg>`;

const browser = await chromium.launch({ channel: process.argv[2] });
const page = await browser.newPage();
for (const [name, size, zoom] of /** @type {const} */ ([
  ["icon-192", 192, 1], ["icon-512", 512, 1], ["icon-maskable-512", 512, 0.8], ["apple-touch-icon", 180, 0.98],
])) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;width:${size}px;height:${size}px}svg{display:block}</style>${svg(zoom)}`);
  await page.screenshot({ path: fileURLToPath(new URL(`../icons/${name}.png`, import.meta.url)) });
}
await browser.close();
