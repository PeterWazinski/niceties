import test from "node:test";
import assert from "node:assert/strict";
import { createBotClient } from "../../js/bots/bot-client.js";
import { botSeed, decideCard, decideRow } from "../../js/bots/bot.js";
import { dealUnseen, searchCard, unseenCards } from "../../js/bots/pimc.js";
import { copyTable, playTurn, risk, safest, tableOf } from "../../js/bots/sim.js";
import { playerView } from "../../js/bots/view.js";
import { SIMULATIONS } from "../../js/config.js";
import { createRng } from "../../js/rng.js";
import { cheapestRow } from "../../js/rules.js";
import { apply, createGame, waitingFor } from "../../js/state.js";
import { playRound } from "../../tools/eval/round.js";

const start = (seed, players) => apply(createGame(seed, players), { type: "next" });
/** One step with random cards and the cheapest row. */
function step(state, rng) {
  const [player] = waitingFor(state);
  if (player === undefined) return apply(state, { type: "next" });
  if (state.phase === "CHOOSE_ROW") return apply(state, { type: "chooseRow", player, row: cheapestRow(state.rows) });
  return apply(state, { type: "choose", player, card: state.hands[player][rng.int(state.hands[player].length)] });
}

test("a bot sees neither the hands of others nor cards that lie face down", () => {
  let state = start(1);
  state = apply(state, { type: "choose", player: 0, card: state.hands[0][3] });
  const view = playerView(state, 2);
  assert.deepEqual(Object.keys(view).sort(), ["hand", "handSizes", "nests", "player", "queue", "rows", "totals", "turn"]);
  assert.deepEqual(view.handSizes, [10, 10, 10, 10]);
  const known = new Set([...state.hands[2], ...state.rows.flat()]);
  assert.ok([view.hand, view.rows, view.queue, view.nests].flat(3).every((card) => known.has(card)));
});

test("a bot decides the same whatever the human has chosen, and the same again", () => {
  const state = start(2);
  const decisions = state.hands[0].map((card) => {
    const chosen = apply(state, { type: "choose", player: 0, card });
    return [1, 2, 3].map((player) => decideCard(playerView(chosen, player), 60, botSeed(chosen, player)));
  });
  for (const decision of decisions) assert.deepEqual(decision, decisions[0]);
});

test("the fast simulation gives the same stings as the rules of the game", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const rng = createRng(seed + 77);
    let state = start(seed, 3 + (seed % 3));
    const table = tableOf(state.rows);
    const costs = state.hands.map(() => 0);
    while (state.phase !== "ROUND_DONE") {
      if (state.phase === "PLACE" && state.queue.length === state.hands.length && state.event === null) {
        playTurn(table, state.hands.map((_, player) => state.played.find((play) => play.player === player).card), costs);
      }
      state = step(state, rng);
    }
    assert.deepEqual(costs, state.totals, `seed ${seed}`);
    assert.deepEqual(table, tableOf(state.rows));
  }
});

test("dealt worlds never contradict what the bot has seen", () => {
  for (let seed = 0; seed < 100; seed++) {
    const rng = createRng(seed);
    let state = start(seed);
    while (state.phase !== "ROUND_DONE") {
      if (state.phase === "CHOOSE" && state.chosen.every((card) => card === null)) {
        const view = playerView(state, 1);
        const unseen = unseenCards(view);
        for (const player of [0, 2, 3]) assert.ok(state.hands[player].every((card) => unseen.includes(card)), "the real hands are possible");
        const hands = dealUnseen(view, unseen, rng);
        assert.deepEqual(hands.map((hand) => hand.length), view.handSizes);
        assert.deepEqual(hands[1], view.hand);
        const cards = [...hands, ...view.rows, ...view.nests].flat();
        assert.equal(new Set(cards).size, cards.length);
      }
      state = step(state, rng);
    }
  }
});

test("the quick estimate avoids full rows and likes small differences", () => {
  const table = tableOf([[20], [30, 31, 32, 33, 34], [50], [70, 77, 88]]);
  assert.ok(risk(table, 35) > risk(table, 21), "the sixth card costs the row");
  assert.ok(risk(table, 104) > risk(table, 51), "a large gap may fill up");
  assert.equal(safest(table, [5, 35, 51, 104]), 2);
  const copy = copyTable(table);
  playTurn(copy, [35], [0]);
  assert.deepEqual(table, tableOf([[20], [30, 31, 32, 33, 34], [50], [70, 77, 88]]), "a copy leaves the table alone");
});

test("the search finds an obvious card", () => {
  // 35 takes a row full of stings, 51 is safe behind the 50.
  const view = { player: 0, turn: 9, hand: [35, 51], handSizes: [2, 2, 2, 2], rows: [[1], [11, 22, 33], [50], [99, 100, 101, 102, 103]], queue: [], nests: [[], [], [], []], totals: [0, 0, 0, 0] };
  view.rows[1] = [10, 11, 22, 30, 33];
  assert.equal(searchCard(view, 200, createRng(1)), 51);
  assert.equal(searchCard({ ...view, hand: [35], handSizes: [1, 1, 1, 1] }, 200, createRng(1)), 35, "the last card needs no search");
});

test("every level always gives a card of the hand", () => {
  for (const simulations of [0, 1, 5, SIMULATIONS.easy]) {
    for (let seed = 0; seed < 20; seed++) {
      const view = playerView(start(seed), seed % 4);
      assert.ok(view.hand.includes(decideCard(view, simulations, seed)));
    }
  }
  assert.ok(SIMULATIONS.easy < SIMULATIONS.medium && SIMULATIONS.medium < SIMULATIONS.hard);
});

test("bots take the cheapest row", () => {
  assert.equal(decideRow({ rows: [[55], [10], [3, 4], [1, 2]] }), 2);
});

test("the simulator repeats itself, and a searching bot beats random cards", () => {
  const rounds = Array.from({ length: 120 }, (_, i) => playRound([SIMULATIONS.medium, -1, -1, -1], i, i));
  assert.deepEqual(playRound([SIMULATIONS.medium, -1, -1, -1], 7, 7), rounds[7]);
  const sum = [0, 1, 2, 3].map((i) => rounds.reduce((total, row) => total + row[i], 0));
  assert.ok(sum[0] * 1.5 < Math.min(...sum.slice(1)), `stings: ${sum}`);
});

test("without a worker the client thinks in the page and answers the same", async () => {
  const client = createBotClient({ useWorker: false });
  const view = playerView(start(3), 1);
  assert.equal(await client.decide(view, 50, 9), decideCard(view, 50, 9));
});
