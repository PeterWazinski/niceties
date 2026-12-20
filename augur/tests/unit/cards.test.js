import test from "node:test";
import assert from "node:assert/strict";
import { CARDS, cardId, isJester, isWizard, rankOf, suitOf } from "../../js/cards.js";
import { SUITS } from "../../js/config.js";

test("60 cards with unique ids", () => {
  assert.equal(CARDS.length, 60);
  assert.deepEqual(CARDS.map((card) => card.id), [...Array(60).keys()]);
});

test("13 ranks per suit, four wizards and four jesters in four colours", () => {
  for (const suit of SUITS) {
    const ranks = CARDS.filter((card) => suitOf(card.id) === suit).map((card) => card.rank);
    assert.deepEqual(ranks, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  }
  for (const is of [isWizard, isJester]) {
    const special = CARDS.filter((card) => is(card.id));
    assert.equal(special.length, 4);
    assert.equal(new Set(special.map((card) => card.suit)).size, 4);
    assert.ok(special.every((card) => suitOf(card.id) === null && rankOf(card.id) === 0));
  }
});

test("cardId is the inverse of suit and rank", () => {
  for (const card of CARDS.filter((c) => c.kind === "suit")) {
    assert.equal(cardId(card.suit, card.rank), card.id);
  }
});
