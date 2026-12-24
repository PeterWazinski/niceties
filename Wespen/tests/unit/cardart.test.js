import test from "node:test";
import assert from "node:assert/strict";
import { CARDS, stingsOf } from "../../js/cards.js";
import { backSvg, cardSvg, combSvg, GROUND } from "../../js/cardart.js";
import { cardName, translator } from "../../js/i18n.js";

/** Every opened element is closed again, and no number went wrong. */
function assertSvg(svg) {
  assert.match(svg, /^<svg [^>]*viewBox="0 0 100 (140|116)"[^>]*>.*<\/svg>$/);
  const open = [];
  for (const [, close, name, self] of svg.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(open.pop(), name);
    else if (!self) open.push(name);
  }
  assert.deepEqual(open, []);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
}

test("every card shows its number and as many wasps as it has stings", () => {
  for (const form of ["hand", "row"]) {
    for (const card of CARDS) {
      const svg = cardSvg(card, form);
      assertSvg(svg);
      assert.equal(svg.split('class="wasp"').length - 1, stingsOf(card), `wasps of ${card}`);
      const number = /<g class="number".*?<\/g>/.exec(svg)[0];
      assert.equal(number.split("<path").length - 1, String(card).length, `digits of ${card}`);
      assert.ok(svg.includes(`fill="${GROUND[stingsOf(card)]}"`));
    }
    assert.equal(new Set(CARDS.map((card) => cardSvg(card, form))).size, 104, "all cards differ");
  }
});

test("back and sting counter", () => {
  assertSvg(backSvg());
  assertSvg(combSvg(3, false));
  assertSvg(combSvg(27, true));
  assert.notEqual(combSvg(5, true), combSvg(5, false));
});

test("card names in both languages", () => {
  assert.equal(cardName(55, translator("de")), "Karte 55, 7 Wespen");
  assert.equal(cardName(1, translator("de")), "Karte 1, 1 Wespe");
  assert.equal(cardName(10, translator("en")), "Card 10, 3 wasps");
});
