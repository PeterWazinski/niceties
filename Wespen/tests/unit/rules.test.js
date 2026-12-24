import test from "node:test";
import assert from "node:assert/strict";
import { CARDS, stingsOf, sumStings } from "../../js/cards.js";
import { deal } from "../../js/deal.js";
import { createRng } from "../../js/rng.js";
import { cheapestRow, isFull, targetRow } from "../../js/rules.js";
import { isOver, ranking } from "../../js/scoring.js";

test("the deck has 104 cards and 171 stings (PRD 3.2)", () => {
  const count = {};
  for (const card of CARDS) count[stingsOf(card)] = (count[stingsOf(card)] ?? 0) + 1;
  assert.deepEqual(count, { 1: 76, 2: 9, 3: 10, 5: 8, 7: 1 });
  assert.equal(sumStings(CARDS), 171);
  assert.deepEqual([55, 11, 99, 10, 100, 5, 95, 104].map(stingsOf), [7, 5, 5, 3, 3, 2, 2, 1]);
});

test("dealing gives ten sorted cards each and four rows, without repeats", () => {
  for (const players of [3, 4, 5]) {
    const { hands, rows } = deal(createRng(players), players);
    assert.deepEqual(hands.map((hand) => hand.length), Array(players).fill(10));
    assert.deepEqual(rows.map((row) => row.length), [1, 1, 1, 1]);
    for (const hand of hands) assert.deepEqual(hand, [...hand].sort((a, b) => a - b));
    assert.equal(new Set([...hands, ...rows].flat()).size, players * 10 + 4);
  }
  assert.deepEqual(deal(createRng(1), 4), deal(createRng(1), 4));
});

test("a card goes to the row with the smallest difference", () => {
  const rows = [[20], [38], [47], [71]];
  assert.deepEqual([39, 48, 70, 72, 21, 104].map((card) => targetRow(rows, card)), [1, 2, 2, 3, 0, 3]);
  assert.equal(targetRow(rows, 19), -1);
  assert.equal(targetRow(rows, 1), -1);
  assert.equal(targetRow([[3, 90], [50]], 60), 1, "only the last card of a row counts");
});

test("five cards fill a row; the cheapest row is the topmost of equals", () => {
  assert.equal(isFull([1, 2, 3, 4]), false);
  assert.equal(isFull([1, 2, 3, 4, 5]), true);
  assert.equal(cheapestRow([[55], [1, 2], [3, 4], [10]]), 1);
});

test("the game ends at 66 stings; equal stings share a place", () => {
  assert.equal(isOver([65, 0, 0, 0]), false);
  assert.equal(isOver([66, 0, 0, 0]), true);
  assert.equal(isOver([0, 80, 0, 0]), true);
  assert.deepEqual(ranking([20, 66, 20, 30]).map(({ player, place }) => [player, place]), [[0, 1], [2, 1], [3, 3], [1, 4]]);
});
