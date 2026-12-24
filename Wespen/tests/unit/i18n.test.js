import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TEXTS, deviceLanguage } from "../../js/i18n.js";

test("German and English have the same keys", () => {
  assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort());
});

test("every key used in index.html exists", () => {
  const html = fs.readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  for (const [, key] of html.matchAll(/data-(?:text|label)="([^"]+)"/g)) assert.ok(key in TEXTS.de, key);
});

test("the device language is German or English", () => {
  assert.equal(deviceLanguage(["de-CH", "en"]), "de");
  assert.equal(deviceLanguage(["fr-FR"]), "en");
});
