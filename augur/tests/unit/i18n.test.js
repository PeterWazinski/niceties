import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { LEVEL_OPTIONS, SPEED_OPTIONS, SUITS, THEME_OPTIONS, WIZARD_LEAD_OPTIONS } from "../../js/config.js";
import { deviceLanguage, TEXTS, translator } from "../../js/i18n.js";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const sources = readdirSync(new URL("js/", root)).filter((name) => name.endsWith(".js") && name !== "i18n.js")
  .map((name) => read(`js/${name}`)).join("\n");
const page = read("index.html");

test("both languages have the same keys with the same placeholders", () => {
  assert.deepEqual(Object.keys(TEXTS.en).sort(), Object.keys(TEXTS.de).sort());
  const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const key of Object.keys(TEXTS.de)) assert.deepEqual(placeholders(TEXTS.en[key]), placeholders(TEXTS.de[key]), key);
});

test("every key used by the page exists, and no key is left over", () => {
  const inPage = [...page.matchAll(/data-(?:text|label)="(\w+)"/g)].map((match) => match[1]);
  for (const key of inPage) assert.ok(key in TEXTS.de, key);
  // Keys built from a value: options of the settings, card names, styles of the bots.
  const built = [...SUITS, ...LEVEL_OPTIONS, ...SPEED_OPTIONS, ...THEME_OPTIONS, ...WIZARD_LEAD_OPTIONS,
    "rank11", "rank12", "rank13", "rank14", "index11", "index12", "index13", "index14", "on", "off"];
  const unused = Object.keys(TEXTS.de).filter((key) =>
    !inPage.includes(key) && !built.includes(key) && !sources.includes(`"${key}"`));
  assert.deepEqual(unused, []);
});

test("placeholders are filled in and the device language decides", () => {
  assert.equal(translator("de")("round", { n: 2, of: 10 }), "Runde 2 / 10");
  assert.equal(deviceLanguage("de-AT"), "de");
  assert.equal(deviceLanguage("fr-FR"), "en");
});
