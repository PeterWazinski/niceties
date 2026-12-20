import test from "node:test";
import assert from "node:assert/strict";
import { isWizard } from "../../js/cards.js";
import { DEFAULT_SETTINGS, HUMAN } from "../../js/config.js";
import { apply, createGame, currentPlayer, IllegalActionError, restore, serialize } from "../../js/state.js";
import { placeholderAction } from "../../js/bots/placeholder.js";
import { roundPoints } from "../../js/scoring.js";

const settings = (changes = {}) => ({ ...DEFAULT_SETTINGS, ...changes });

/** All states of a game played by the placeholder bot. */
function playOut(start) {
  const states = [start];
  while (states.at(-1).phase !== "GAME_OVER") {
    assert.ok(states.length < 2000, "the game does not end");
    states.push(apply(states.at(-1), placeholderAction(states.at(-1))));
  }
  return states;
}

/** First state, over many seeds, that matches. */
function find(matches, changes) {
  for (let seed = 1; seed < 500; seed++) {
    const state = playOut(createGame(settings(changes), seed)).find(matches);
    if (state) return state;
  }
  throw new Error("no matching state");
}

test("full games with 3, 10 and 15 rounds", () => {
  for (const rounds of [3, 10, 15]) {
    const states = playOut(createGame(settings({ rounds }), 11));
    const end = states.at(-1);
    assert.equal(end.history.length, rounds);

    const dealt = states.filter((s) => s.phase === "BID" && s.bids.every((bid) => bid === null));
    assert.deepEqual(dealt.map((s) => s.round), Array.from({ length: rounds }, (_, i) => i + 1));
    dealt.forEach((s, i) => {
      assert.equal(s.dealer, (dealt[0].dealer + i) % 4, "the dealer moves clockwise");
      assert.equal(s.leader, (s.dealer + 1) % 4);
      assert.equal(currentPlayer(s), s.leader, "left of the dealer bids first");
      assert.ok(s.hands.every((hand) => hand.length === s.round));
    });
    for (const result of end.history) {
      assert.equal(result.won.reduce((a, b) => a + b), result.round);
      assert.deepEqual(result.points, result.bids.map((bid, p) => roundPoints(bid, result.won[p])));
    }
    assert.deepEqual(end.totals, [0, 1, 2, 3].map((p) => end.history.reduce((sum, r) => sum + r.points[p], 0)));
  }
});

test("the first dealer depends on the seed", () => {
  const dealers = new Set(Array.from({ length: 40 }, (_, seed) => createGame(settings(), seed).dealer));
  assert.deepEqual([...dealers].sort(), [0, 1, 2, 3]);
});

test("a flipped wizard with the human as dealer asks for the trump", () => {
  const state = find((s) => s.phase === "CHOOSE_TRUMP" && s.dealer === HUMAN);
  assert.ok(isWizard(state.trumpCard));
  assert.equal(state.trump, null);
  assert.equal(currentPlayer(state), HUMAN);

  const after = apply(state, { type: "chooseTrump", player: HUMAN, suit: "hearts" });
  assert.equal(after.phase, "BID");
  assert.equal(after.trump, "hearts");
  assert.equal(currentPlayer(after), 1);
});

test("illegal actions are rejected and leave the state unchanged", () => {
  const bidding = find((s) => s.phase === "BID" && s.bids.filter((b) => b !== null).length === 3);
  const playing = find((s) => s.phase === "PLAY" && s.trick.length > 0
    && s.hands[currentPlayer(s)].length > 1);
  const player = currentPlayer(playing);
  const locked = bidding.round - bidding.bids.reduce((sum, bid) => sum + (bid ?? 0), 0);

  const cases = [
    [bidding, { type: "bid", player: (currentPlayer(bidding) + 1) % 4, value: 0 }],
    [bidding, { type: "bid", player: currentPlayer(bidding), value: bidding.round + 1 }],
    [bidding, { type: "play", player: currentPlayer(bidding), card: bidding.hands[currentPlayer(bidding)][0] }],
    [bidding, { type: "next" }],
    [playing, { type: "play", player: (player + 1) % 4, card: playing.hands[(player + 1) % 4][0] }],
    [playing, { type: "play", player, card: playing.hands[(player + 1) % 4][0] }],
    [playing, { type: "bid", player, value: 0 }],
  ];
  if (locked >= 0) cases.push([bidding, { type: "bid", player: currentPlayer(bidding), value: locked }]);
  for (const [state, action] of cases) {
    const before = serialize(state);
    assert.throws(() => apply(state, action), IllegalActionError, JSON.stringify(action));
    assert.equal(serialize(state), before);
  }
});

test("the dealer rule can be switched off", () => {
  const state = find((s) => s.phase === "BID" && s.bids.filter((b) => b !== null).length === 3
    && s.bids.reduce((sum, b) => sum + (b ?? 0), 0) <= s.round, { dealerRule: false });
  const value = state.round - state.bids.reduce((sum, b) => sum + (b ?? 0), 0);
  assert.equal(apply(state, { type: "bid", player: currentPlayer(state), value }).phase, "PLAY");
});

test("settings are frozen when the game starts", () => {
  const mine = settings({ rounds: 3 });
  const game = createGame(mine, 1);
  mine.rounds = 15;
  assert.deepEqual(game.settings, { rounds: 3, level: "intermediate", dealerRule: true, wizardLead: "nextSuit", headband: false });
});

test("saving and loading at any point gives the same game", () => {
  const states = playOut(createGame(settings({ rounds: 10 }), 5));
  const phases = new Set(states.map((s) => s.phase));
  for (const phase of ["DEAL", "BID", "PLAY", "TRICK_DONE", "ROUND_DONE", "GAME_OVER"]) assert.ok(phases.has(phase), phase);
  // Reload at every single state and compare the following one.
  for (let i = 0; i + 1 < states.length; i++) {
    const loaded = restore(serialize(states[i]));
    assert.deepEqual(apply(loaded, placeholderAction(loaded)), states[i + 1]);
  }
  const choosing = find((s) => s.phase === "CHOOSE_TRUMP");
  assert.deepEqual(restore(serialize(choosing)), choosing);
  assert.throws(() => restore("{}"));
});
