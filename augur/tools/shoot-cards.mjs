/** Writes the contact sheets as pictures to design/reference/cards/. `node tools/shoot-cards.mjs` */
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const server = spawn(process.execPath, [fileURLToPath(new URL("tests/e2e/server.js", root))], { stdio: "ignore" });
const browser = await chromium.launch();
try {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const page = await browser.newPage({ viewport: { width: 1420, height: 400 } });
  for (const [name, query] of [["deck-de", "lang=de"], ["deck-en", "lang=en"]]) {
    await page.goto(`http://localhost:4175/tools/card-sheet.html?${query}`);
    await page.waitForFunction(() => [...document.images].every((image) => image.complete));
    await page.screenshot({ path: fileURLToPath(new URL(`design/reference/cards/${name}.png`, root)), fullPage: true });
  }
} finally {
  await browser.close();
  server.kill();
}
