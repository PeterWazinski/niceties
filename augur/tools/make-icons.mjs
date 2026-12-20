/** Draws the app icons (the augur's eye of the card back) into icons/: `node tools/make-icons.mjs`. */
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

/** @param {number} zoom share of the icon that the eye fills; maskable icons need a wider margin */
const svg = (zoom) => {
  const rays = Array.from({ length: 16 }, (_, i) =>
    `<path d="M0-60L0-${i % 2 ? 74 : 90}" transform="rotate(${i * 22.5})"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="100%" height="100%">
    <rect x="-100" y="-100" width="200" height="200" fill="#0a2846"/>
    <g transform="scale(${zoom})" stroke="#eac55f" stroke-width="7" stroke-linecap="round" fill="none">
      <circle r="50"/>${rays}<path d="M-38 0Q0-36 38 0Q0 36-38 0Z"/><circle r="12" fill="#eac55f"/>
    </g></svg>`;
};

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
