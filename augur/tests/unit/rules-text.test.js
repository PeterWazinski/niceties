import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseRules, rulesModule } from "../../tools/build-rules.mjs";
import { RULES } from "../../js/rules-text.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const german = read("../../design/spielregeln.md");
const english = read("../../design/rules-en.md");

test("rules-text.js is up to date with both texts", () => {
  assert.equal(read("../../js/rules-text.js"), rulesModule(german, english), "run node tools/build-rules.mjs");
  assert.deepEqual(RULES, { de: parseRules(german), en: parseRules(english) });
});

test("it has every section and both house rules with their options", () => {
  const titles = [...german.slice(german.indexOf("## Worum es geht")).matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(RULES.de.map((section) => section.title), titles);
  for (const sections of Object.values(RULES)) {
    const options = sections.flatMap((s) => s.blocks).flatMap((b) => b.items ?? []).flatMap((i) => (i.option ? [i.option] : []));
    assert.deepEqual(options, ["wizardLead:nextSuit", "wizardLead:free", "dealerRule:true", "dealerRule:false", "headband:true", "headband:false"]);
  }
});

test("German and English rules have the same structure", () => {
  const shape = (sections) => sections.map((section) => section.blocks.map((block) =>
    [block.type, block.id ?? "", (block.items ?? []).map((item) => item.sub?.length ?? 0)]));
  assert.deepEqual(shape(RULES.en), shape(RULES.de));
});

test("the badge of the forehead round sits on the matching item", () => {
  for (const [lang, on, off] of [["de", "*An*", "*Aus*"], ["en", "*On*", "*Off*"]]) {
    const items = RULES[lang].flatMap((section) => section.blocks).flatMap((block) => block.items ?? []);
    assert.ok(items.find((item) => item.option === "headband:true")?.text.startsWith(on));
    assert.ok(items.find((item) => item.option === "headband:false")?.text.startsWith(off));
  }
});
