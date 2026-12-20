import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, HUMAN } from "../../js/config.js";
import { allowedBids, headbandBidding } from "../../js/rules.js";
import { apply, createGame, currentPlayer } from "../../js/state.js";
import { botSeed, decideBid, decideTrump } from "../../js/bots/bot.js";
import { winChance } from "../../js/bots/headband.js";
import { profileFor, seatProfile } from "../../js/bots/profiles.js";
import { playerView } from "../../js/bots/view.js";
import { botAction } from "./bot-games.js";

const settings = { ...DEFAULT_SETTINGS, rounds: 3, headband: true };
/** Round 1 up to the first bid. */
const firstBid = (seed, changes = {}) => {
  let state = apply(createGame({ ...settings, ...changes }, seed), { type: "next" });
  return state;
};
const view = (changes) => ({
  player: 0, settings, round: 1, dealer: 3, hand: [], handSizes: [1, 1, 1, 1], trumpCard: 2, trump: "spades",
  bids: [null, null, null, null], leader: 0, trick: [], tricksWon: [0, 0, 0, 0], tricks: [], seen: [null, [20], [21], [22]],
  ...changes,
});

test("a bot sees the cards of the others in round 1 but not its own, and the card once the bids are in", () => {
  let state = firstBid(3);
  assert.ok(headbandBidding(state));
  for (let player = 0; player < 4; player++) {
    const v = playerView(state, player);
    assert.deepEqual(v.hand, [], "own card hidden");
    assert.deepEqual(v.handSizes, [1, 1, 1, 1]);
    v.seen.forEach((cards, other) => assert.deepEqual(cards, other === player ? null : state.hands[other]));
  }
  while (state.phase === "CHOOSE_TRUMP" || state.phase === "BID") {
    const player = currentPlayer(state);
    const action = state.phase === "BID" ? { type: "bid", player, value: allowedBids(1, state.bids, state.settings)[0] }
      : { type: "chooseTrump", player, suit: "hearts" };
    state = apply(state, action);
  }
  assert.equal(state.phase, "PLAY");
  assert.ok(!headbandBidding(state));
  assert.deepEqual(playerView(state, 1).hand, state.hands[1]);
  assert.ok(playerView(state, 1).seen.every((cards) => cards === null));
});

test("with the setting off, round 1 is as before", () => {
  const state = firstBid(3, { headband: false });
  assert.equal(state.settings.headband, false);
  assert.ok(!headbandBidding(state));
  for (let player = 0; player < 4; player++) {
    const v = playerView(state, player);
    assert.deepEqual(v.hand, state.hands[player]);
    assert.ok(v.seen.every((cards) => cards === null));
  }
  // The setting only has an effect in round 1.
  assert.ok(!headbandBidding({ settings, round: 2, phase: "BID" }));
});

test("the chance to take the trick is worked out exactly from the visible cards", () => {
  // A wizard sits behind the bot in the order of play: only an own wizard (3 of 56 possible cards) beats it.
  const wizardLater = view({ seen: [null, [20], [52], [22]], leader: 0 });
  assert.ok(Math.abs(winChance(wizardLater, "spades") - 3 / 56) < 1e-9);
  // A wizard sits in front of the bot: it can never win.
  assert.equal(winChance(view({ seen: [null, [20], [52], [22]], leader: 1 }), "spades"), 0);
  // Three jesters are visible: every suit card of the bot wins.
  const jesters = view({ seen: [null, [56], [57], [58]], leader: 1 });
  assert.ok(winChance(jesters, "spades") > 0.9);
});

test("bots bid 1 when their card is likely to win and 0 when it cannot", () => {
  const profile = profileFor("expert", "balanced");
  const strong = view({ seen: [null, [56], [57], [58]], leader: 1 });
  const hopeless = view({ seen: [null, [20], [52], [22]], leader: 1 });
  for (let seed = 1; seed < 20; seed++) {
    assert.equal(decideBid(strong, profile, seed), 1);
    assert.equal(decideBid(hopeless, profile, seed), 0);
  }
});

test("the dealer rule still holds for a bot that cannot see its card", () => {
  const profile = profileFor("expert", "balanced");
  // The others bid 1, 0, 0: the dealer must not bid 0, which would make the sum equal the one trick.
  const forced = view({ player: 3, dealer: 3, bids: [1, 0, 0, null], leader: 0, seen: [[20], [21], [22], null] });
  for (let seed = 1; seed < 10; seed++) assert.equal(decideBid(forced, profile, seed), 1);
});

test("a dealing bot chooses the trump suit from what it sees", () => {
  const suit = decideTrump(view({ player: 3, dealer: 3, trump: null, seen: [[20], [21], [22], null], leader: 0 }), profileFor("expert", "balanced"));
  assert.ok(["spades", "hearts", "diamonds", "clubs"].includes(suit));
});

test("bots play whole games with the forehead round and make only allowed moves", () => {
  const profiles = [HUMAN, 1, 2, 3].map((seat) => seatProfile("intermediate", seat));
  profiles.forEach((profile) => (profile.play.rollouts = 4));
  for (let seed = 1; seed <= 10; seed++) {
    let state = createGame({ ...settings, rounds: 3 }, seed);
    while (state.phase !== "GAME_OVER") state = apply(state, botAction(state, profiles));
    assert.equal(state.history.length, 3);
  }
});
