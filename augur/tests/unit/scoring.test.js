import test from "node:test";
import assert from "node:assert/strict";
import { ranking, roundPoints } from "../../js/scoring.js";
import { DEFAULT_SETTINGS } from "../../js/config.js";

test("20 + 10 per trick for a hit, -10 per trick of difference otherwise", () => {
  assert.equal(roundPoints(0, 0), 20);
  assert.equal(roundPoints(2, 2), 40);
  assert.equal(roundPoints(2, 1), -10);
  assert.equal(roundPoints(1, 4), -30);
});

test("ranking shares places on equal scores", () => {
  assert.deepEqual(ranking([10, 40, 10, -20]), [
    { player: 1, score: 40, rank: 1 },
    { player: 0, score: 10, rank: 2 },
    { player: 2, score: 10, rank: 2 },
    { player: 3, score: -20, rank: 4 },
  ]);
});

test("default settings of PRD 3.8", () => {
  assert.deepEqual(DEFAULT_SETTINGS, {
    rounds: 10, level: "intermediate", dealerRule: true, wizardLead: "nextSuit", headband: false,
    speed: "normal", theme: "navy", language: null,
  });
});
