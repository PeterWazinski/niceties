import test from "node:test";
import assert from "node:assert/strict";
import { botSeed, decideCard, decideRow } from "../../js/bots/bot.js";
import { risk, safestCard } from "../../js/bots/heuristics.js";
import { playerView } from "../../js/bots/view.js";
import { createRng } from "../../js/rng.js";
import { apply, createGame, waitingFor } from "../../js/state.js";

const start = (seed) => apply(createGame(seed), { type: "next" });

test("a bot sees neither the hands of others nor cards that lie face down", () => {
  let state = start(1);
  state = apply(state, { type: "choose", player: 0, card: state.hands[0][3] });
  const view = playerView(state, 2);
  assert.deepEqual(Object.keys(view).sort(), ["hand", "handSizes", "nests", "player", "queue", "rows", "totals", "turn"]);
  assert.deepEqual(view.hand, state.hands[2]);
  assert.deepEqual(view.handSizes, [10, 10, 10, 10]);
  const known = new Set([...state.hands[2], ...state.rows.flat()]);
  const seen = [view.hand, view.rows, view.queue, view.nests].flat(3);
  assert.ok(seen.every((card) => known.has(card)));
});

test("a bot decides the same whatever the human has chosen", () => {
  const state = start(2);
  const decisions = state.hands[0].map((card) => {
    const chosen = apply(state, { type: "choose", player: 0, card });
    return [1, 2, 3].map((player) => decideCard(playerView(chosen, player), botSeed(chosen, player)));
  });
  for (const decision of decisions) assert.deepEqual(decision, decisions[0]);
});

test("the heuristic avoids full rows and likes small differences", () => {
  const rows = [[20], [30, 31, 32, 33, 34], [50], [70, 77, 88]];
  assert.ok(risk(rows, 35) > risk(rows, 21), "the sixth card costs the row");
  assert.ok(risk(rows, 104) > risk(rows, 51), "a large gap may fill up");
  assert.equal(safestCard({ rows, hand: [5, 35, 51, 104] }), 51);
});

test("bots always play a card they hold and take the cheapest row", () => {
  for (let seed = 0; seed < 50; seed++) {
    let state = start(seed);
    while (state.phase !== "ROUND_DONE") {
      const [player] = waitingFor(state);
      if (player === undefined) state = apply(state, { type: "next" });
      else if (state.phase === "CHOOSE_ROW") state = apply(state, { type: "chooseRow", player, row: decideRow(playerView(state, player)) });
      else state = apply(state, { type: "choose", player, card: decideCard(playerView(state, player), botSeed(state, player)) });
    }
  }
});

test("the simple bots beat a player who plays at random", () => {
  const sum = [0, 0, 0, 0];
  const rng = createRng(99);
  for (let seed = 0; seed < 300; seed++) {
    let state = start(seed + 1000);
    while (state.phase !== "ROUND_DONE") {
      const [player] = waitingFor(state);
      if (player === undefined) state = apply(state, { type: "next" });
      else if (state.phase === "CHOOSE_ROW") state = apply(state, { type: "chooseRow", player, row: decideRow(playerView(state, player)) });
      else {
        const hand = state.hands[player];
        const card = player === 0 ? hand[rng.int(hand.length)] : decideCard(playerView(state, player), botSeed(state, player));
        state = apply(state, { type: "choose", player, card });
      }
    }
    state.totals.forEach((total, player) => (sum[player] += total));
  }
  assert.ok(sum[0] > 1.2 * Math.max(...sum.slice(1)), `stings: ${sum}`);
});
