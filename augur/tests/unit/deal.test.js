import test from "node:test";
import assert from "node:assert/strict";
import { isJester, isWizard, suitOf } from "../../js/cards.js";
import { deal } from "../../js/deal.js";
import { createRng } from "../../js/rng.js";

/** First seed whose deal matches. */
function dealWhere(round, rounds, matches) {
  for (let seed = 1; seed < 5000; seed++) {
    const result = deal(createRng(seed), round, rounds);
    if (matches(result)) return result;
  }
  throw new Error("no matching seed");
}

test("round n deals n different cards to each player", () => {
  const { hands, trumpCard } = deal(createRng(7), 9, 10);
  assert.deepEqual(hands.map((hand) => hand.length), [9, 9, 9, 9]);
  assert.equal(new Set([...hands.flat(), trumpCard]).size, 37);
});

test("a suit card as trump card sets the trump", () => {
  const result = dealWhere(3, 10, (r) => suitOf(r.trumpCard) !== null);
  assert.equal(result.trump, suitOf(result.trumpCard));
  assert.equal(result.needsTrumpChoice, false);
});

test("a jester means no trump", () => {
  const result = dealWhere(3, 10, (r) => isJester(r.trumpCard));
  assert.equal(result.trump, null);
  assert.equal(result.needsTrumpChoice, false);
});

test("a wizard asks the dealer for the trump", () => {
  const result = dealWhere(3, 10, (r) => isWizard(r.trumpCard));
  assert.equal(result.trump, null);
  assert.equal(result.needsTrumpChoice, true);
});

test("the last round of a game never has a trump", () => {
  for (const rounds of [3, 10, 15]) {
    for (let seed = 1; seed <= 50; seed++) {
      const result = deal(createRng(seed), rounds, rounds);
      assert.deepEqual([result.trumpCard, result.trump, result.needsTrumpChoice], [null, null, false]);
    }
  }
});

test("the same seed deals the same cards, and the state of the generator continues", () => {
  assert.deepEqual(deal(createRng(3), 5, 10), deal(createRng(3), 5, 10));
  const rng = createRng(3);
  rng.next();
  const copy = createRng(rng.getState());
  assert.equal(copy.next(), rng.next());
});
