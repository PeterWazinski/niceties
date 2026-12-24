import test from "node:test";
import assert from "node:assert/strict";
import { INSTANT, PACES } from "../../js/config.js";
import { apply, createGame, waitingFor } from "../../js/state.js";
import { stepsOf } from "../../js/steps.js";

const types = (kind) => stepsOf({ kind }, PACES.normal).map((step) => step.type);

test("the steps tell what happens in the right order", () => {
  assert.deepEqual(types("add"), ["mark", "fly", "rest"]);
  assert.deepEqual(types("full"), ["mark", "fly", "alarm", "collect", "settle", "rest"], "the sixth card comes before the row is taken");
  assert.deepEqual(types("low"), ["mark", "collect", "fly", "rest"], "the row is taken before the card gets its place");
});

test("every step has its time in every pace, and slow is slower than fast", () => {
  for (const kind of ["add", "full", "low"]) {
    const time = (pace) => stepsOf({ kind }, pace).reduce((sum, step) => sum + step.ms, 0);
    assert.ok(time(PACES.slow) > time(PACES.normal) && time(PACES.normal) > time(PACES.fast) && time(PACES.fast) > 0);
    assert.equal(time(INSTANT), 0);
    for (const step of stepsOf({ kind }, PACES.fast)) assert.ok(step.ms > 0, step.type);
  }
});

test("a turn is shown card by card in ascending order", () => {
  let state = apply(createGame(5), { type: "next" });
  for (const player of [0, 1, 2, 3]) state = apply(state, { type: "choose", player, card: state.hands[player][0] });
  const shown = [];
  while (state.phase === "PLACE" || state.phase === "CHOOSE_ROW") {
    const [player] = waitingFor(state);
    state = apply(state, player === undefined ? { type: "next" } : { type: "chooseRow", player, row: 0 });
    if (state.phase !== "CHOOSE_ROW") shown.push(state.event.card);
  }
  assert.equal(shown.length, 4);
  assert.deepEqual(shown, [...shown].sort((a, b) => a - b));
});
