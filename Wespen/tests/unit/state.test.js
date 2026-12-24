import test from "node:test";
import assert from "node:assert/strict";
import { sumStings } from "../../js/cards.js";
import { createRng } from "../../js/rng.js";
import { cheapestRow } from "../../js/rules.js";
import { IllegalActionError, apply, createGame, restore, serialize, waitingFor } from "../../js/state.js";

/** A state in phase CHOOSE with the given rows, in which every player holds just the cards needed. */
function table(rows, hands, changes = {}) {
  return { ...apply(createGame(1, hands.length), { type: "next" }), rows, hands, ...changes };
}
/** Everybody plays the only card of the hand. */
const playAll = (state) => state.hands.reduce((s, [card], player) => apply(s, { type: "choose", player, card }), state);
const next = (state) => apply(state, { type: "next" });
const ends = (state) => state.rows.map((row) => row.at(-1));

test("cards are placed in ascending order at the row with the smallest difference", () => {
  let state = playAll(table([[20], [38], [47], [71]], [[72], [39], [70], [48]]));
  assert.equal(state.phase, "PLACE");
  const order = [];
  while (state.phase === "PLACE") {
    state = next(state);
    order.push([state.event.player, state.event.card, state.event.row, state.event.kind]);
  }
  assert.deepEqual(order, [[1, 39, 1, "add"], [3, 48, 2, "add"], [2, 70, 2, "add"], [0, 72, 3, "add"]]);
  assert.deepEqual(state.rows, [[20], [38, 39], [47, 48, 70], [71, 72]]);
  assert.equal(state.phase, "CHOOSE");
  assert.equal(state.turn, 2);
});

test("the sixth card takes the row and starts it again", () => {
  const state = next(playAll(table([[8, 9, 13, 16, 20], [38], [47], [71]], [[24]])));
  assert.deepEqual(state.event, { player: 0, card: 24, row: 0, kind: "full", taken: [8, 9, 13, 16, 20], stings: 7 });
  assert.deepEqual(state.rows[0], [24]);
  assert.deepEqual(state.nests, [[8, 9, 13, 16, 20]]);
});

test("a card that is too low takes a row of the player's choice, and the next card may follow it", () => {
  let state = next(playAll(table([[20], [38], [47], [71]], [[9], [6]])));
  assert.equal(state.phase, "CHOOSE_ROW");
  assert.deepEqual(waitingFor(state), [1]);
  state = apply(state, { type: "chooseRow", player: 1, row: 1 });
  assert.deepEqual([state.event.kind, state.event.taken, state.event.stings], ["low", [38], 1]);
  state = next(state);
  assert.deepEqual(state.rows, [[20], [6, 9], [47], [71]]);
});

test("a row can fill up within a turn", () => {
  let state = playAll(table([[20], [38], [44, 45, 46, 47], [71]], [[52], [50]]));
  state = next(next(state));
  assert.deepEqual([state.event.player, state.event.kind, state.event.taken], [0, "full", [44, 45, 46, 47, 50]]);
  assert.deepEqual(ends(state), [20, 38, 52, 71]);
});

test("an earlier card can change where a later one goes", () => {
  // Without the 5 the 62 would be the sixth card of the first row. The 5 takes that row, so 62 follows the 58.
  let state = playAll(table([[10, 11, 12, 13, 60], [30], [40], [58]], [[62], [5]]));
  state = apply(next(state), { type: "chooseRow", player: 1, row: 0 });
  state = next(state);
  assert.deepEqual([state.event.row, state.event.kind], [3, "add"]);
});

test("the lowest and the highest card", () => {
  let state = next(playAll(table([[2], [38], [47], [103]], [[1], [104]])));
  assert.equal(state.phase, "CHOOSE_ROW");
  state = next(apply(state, { type: "chooseRow", player: 0, row: 3 }));
  assert.deepEqual(state.rows, [[2], [38], [47, 104], [1]]);
});

test("actions that are not allowed throw and leave the state alone", () => {
  const state = table([[20], [38], [47], [71]], [[72], [6]]);
  const before = serialize(state);
  const illegal = (s, action) => assert.throws(() => apply(s, action), IllegalActionError);
  illegal(state, { type: "choose", player: 0, card: 6 });
  illegal(state, { type: "chooseRow", player: 0, row: 0 });
  illegal(state, { type: "next" });
  const chosen = apply(state, { type: "choose", player: 0, card: 72 });
  assert.deepEqual(waitingFor(chosen), [1]);
  assert.deepEqual(chosen.hands[0], [72], "the card stays in the hand until all have chosen");
  illegal(chosen, { type: "choose", player: 0, card: 72 });
  const low = next(playAll(state));
  illegal(low, { type: "next" });
  illegal(low, { type: "chooseRow", player: 0, row: 0 });
  illegal(low, { type: "chooseRow", player: 1, row: 4 });
  illegal(low, { type: "choose", player: 1, card: 6 });
  assert.equal(serialize(state), before);
});

test("the game ends only after a round, at 66 stings", () => {
  const last = (total) => next(playAll(table([[1], [2], [3], [4]], [[9], [50]], { turn: 10, totals: [total, 0] })));
  let state = next(last(65));
  assert.equal(state.phase, "ROUND_DONE");
  assert.deepEqual(state.totals, [65, 0]);
  assert.equal(next(state).phase, "CHOOSE");
  assert.equal(next(state).round, 2);
  state = next(last(66));
  assert.equal(next(state).phase, "GAME_OVER");
  assert.throws(() => next(next(state)), IllegalActionError);
  // Beyond 66 in the middle of a round nothing happens.
  state = next(next(playAll(table([[1], [2], [3], [4]], [[9, 10], [50, 51]], { totals: [70, 0] }))));
  assert.equal(state.phase, "CHOOSE");
});

/** The next action of a player who plays at random. */
function randomAction(state, rng) {
  const [player] = waitingFor(state);
  if (player === undefined) return { type: "next" };
  if (state.phase === "CHOOSE_ROW") return { type: "chooseRow", player, row: rng.int(4) };
  return { type: "choose", player, card: state.hands[player][rng.int(state.hands[player].length)] };
}

test("random games keep all cards and rows in order and come to an end", () => {
  for (const [players, games] of [[4, 1000], [3, 100], [5, 100]]) {
    for (let seed = 0; seed < games; seed++) {
      const rng = createRng(seed + 5000);
      let state = createGame(seed, players);
      let low = "";
      for (let steps = 0; state.phase !== "GAME_OVER"; steps++) {
        assert.ok(steps < 20000, "the game does not end");
        const action = randomAction(state, rng);
        if (action.type === "chooseRow") {
          const turn = `${state.round}/${state.turn}`;
          assert.notEqual(turn, low, "at most one card per turn is too low");
          low = turn;
        }
        state = apply(state, action);
        if (state.phase === "DEAL") continue;
        const cards = [...state.hands, ...state.rows, ...state.nests, state.queue.map((p) => p.card)].flat();
        if (cards.length !== players * 10 + 4 || new Set(cards).size !== cards.length) assert.fail("cards are lost or doubled");
        for (const row of state.rows) {
          if (row.length < 1 || row.length > 5 || row.some((card, i) => i && card <= row[i - 1])) assert.fail(`bad row ${row}`);
        }
      }
      assert.deepEqual(state.totals, state.history.reduce((sum, stings) => sum.map((total, i) => total + stings[i])));
      assert.ok(Math.max(...state.totals) >= 66);
      assert.deepEqual(state.history.at(-1), state.nests.map(sumStings));
    }
  }
});

test("a game that is saved and loaded after every action goes on the same", () => {
  const play = (reload) => {
    const rng = createRng(3);
    let state = createGame(42);
    while (state.phase !== "GAME_OVER") {
      state = apply(state, randomAction(state, rng));
      if (reload) state = restore(serialize(state));
    }
    return state;
  };
  assert.deepEqual(play(true), play(false));
  assert.throws(() => restore("null"));
  assert.throws(() => restore('{"version":2}'));
});

test("the cheapest row is a legal answer for a bot", () => {
  const state = next(playAll(table([[55], [38], [47], [71]], [[6]])));
  const done = apply(state, { type: "chooseRow", player: 0, row: cheapestRow(state.rows) });
  assert.deepEqual(done.nests, [[38]]);
});
