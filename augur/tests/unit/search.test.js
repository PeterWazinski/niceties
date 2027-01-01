import test from "node:test";
import assert from "node:assert/strict";
import { cardId, suitOf } from "../../js/cards.js";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { legalCards } from "../../js/rules.js";
import { apply, createGame, currentPlayer } from "../../js/state.js";
import { createRng } from "../../js/rng.js";
import { botSeed, decideBid, decideCard } from "../../js/bots/bot.js";
import { createBotClient } from "../../js/bots/bot-client.js";
import { placeholderAction } from "../../js/bots/placeholder.js";
import { profileFor } from "../../js/bots/profiles.js";
import { playerView } from "../../js/bots/view.js";
import { determinize, knownVoids, playedCards } from "../../js/bots/search/determinize.js";
import { bidWeight } from "../../js/bots/search/inference.js";
import { createSim, legalMoves, playCard, toMove } from "../../js/bots/search/sim.js";
import { solveMoves } from "../../js/bots/search/endgame.js";
import { searchTree } from "../../js/bots/search/ismcts.js";
import { playRounds } from "./bot-games.js";

const VARIANTS = /** @type {const} */ (["A", "B", "C", "D"]);
const SETTINGS = { ...DEFAULT_SETTINGS };
const [Z, Z2, Z3, N, N2] = [52, 53, 54, 56, 57];

/** A search profile with a fixed budget and no time limit, so that results are reproducible. */
function searcher(algorithm, rollouts = 200, changes = {}) {
  const profile = profileFor("expert", "balanced");
  Object.assign(profile.play, { algorithm, rollouts, timeLimitMs: Infinity }, changes);
  return profile;
}

/** A view of player 0 with sensible defaults; `tricksWon` and `trick` describe the position. */
function view({ round, hand, ...rest }) {
  const trick = rest.trick ?? [];
  const tricks = rest.tricks ?? [];
  const held = round - tricks.length;
  return {
    player: 0, settings: SETTINGS, round, dealer: 3, hand,
    handSizes: [0, 1, 2, 3].map((p) => (p === 0 ? hand.length : held - (trick.some((t) => t.player === p) ? 1 : 0))),
    trumpCard: null, trump: null, bids: [0, 0, 0, 0], leader: 0, tricksWon: [0, 0, 0, 0],
    ...rest, trick, tricks,
  };
}

test("the fast rules of the search agree with the rules of the game", () => {
  for (const wizardLead of ["nextSuit", "free"]) {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      let state = createGame({ ...DEFAULT_SETTINGS, wizardLead }, seed);
      while (!(state.phase === "PLAY" && state.round === 1 + (seed % 10))) state = apply(state, placeholderAction(state));
      const sim = createSim({
        hands: state.hands, trick: [], leader: state.leader, bids: state.bids, won: [0, 0, 0, 0],
        round: state.round, played: 0, trump: state.trump, settings: state.settings,
      });
      while (state.phase !== "ROUND_DONE") {
        if (state.phase === "TRICK_DONE") {
          state = apply(state, { type: "next" });
          continue;
        }
        const player = currentPlayer(state);
        const legal = legalCards(state, player, state.settings);
        assert.equal(toMove(sim), player);
        assert.deepEqual(legalMoves(sim), legal);
        const card = legal[rng.int(legal.length)];
        playCard(sim, card);
        state = apply(state, { type: "play", player, card });
        assert.deepEqual(sim.won, state.tricksWon);
      }
    }
  }
});

test("sampled worlds deal the unseen cards with the right hand sizes and respect voids", () => {
  const hearts = [2, 3, 4].map((rank) => cardId("hearts", rank));
  // Player 2 did not follow hearts.
  const position = view({
    round: 6, hand: [Z, cardId("hearts", 9), cardId("spades", 3), cardId("spades", 4), N],
    tricks: [{ plays: [
      { player: 0, card: hearts[0] }, { player: 1, card: hearts[1] },
      { player: 2, card: cardId("clubs", 7) }, { player: 3, card: hearts[2] },
    ], winner: 3 }],
    trick: [{ player: 3, card: cardId("diamonds", 5) }], leader: 3, trumpCard: cardId("spades", 9), trump: "spades",
  });
  assert.deepEqual(knownVoids(position).map((set) => [...set]), [[], [], ["hearts"], []]);
  const rng = createRng(1);
  for (let i = 0; i < 300; i++) {
    const hands = determinize(position, rng, true);
    assert.deepEqual(hands.map((hand) => hand.length), position.handSizes);
    assert.deepEqual(hands[0], position.hand);
    const all = [...hands.flat(), ...playedCards(position).flat(), position.trumpCard];
    assert.equal(new Set(all).size, all.length, "no card twice");
    assert.ok(hands[2].every((card) => suitOf(card) !== "hearts"));
  }
});

test("opponents still get wizards and jesters if the bot holds one (regression to the Python bot)", () => {
  const position = view({ round: 10, hand: [Z, N, ...Array.from({ length: 8 }, (_, i) => i)] });
  const rng = createRng(2);
  const dealt = new Set();
  for (let i = 0; i < 100; i++) determinize(position, rng, true).slice(1).flat().forEach((card) => dealt.add(card));
  for (const card of [Z2, Z3, 55, N2, 58, 59]) assert.ok(dealt.has(card), `card ${card}`);
});

test("inference: a player who bid 0 holds wizards less often", () => {
  const position = view({ round: 5, hand: [0, 1, 2, 3, 4], bids: [1, 0, 2, null] });
  const weigh = bidWeight(position);
  const rng = createRng(3);
  const share = [0, 0];
  const total = [0, 0];
  for (let i = 0; i < 4000; i++) {
    const hands = determinize(position, rng, false);
    const weight = weigh(hands);
    [1, 3].forEach((player, k) => {
      total[k] += weight;
      share[k] += weight * hands[player].filter((card) => card >= 52 && card < 56).length;
    });
  }
  assert.ok(share[0] / total[0] < 0.7 * (share[1] / total[1]), "bid 0 against no bid yet");
});

test("the exact endgame search finds the value computed by hand", () => {
  // Player 2 led and the second wizard of the trick is in play; bid 0: dump the own wizard now.
  const sim = createSim({
    hands: [[Z3, N], [8], [9], [10]].map((hand, p) => (p === 0 ? hand : [hand[0]])),
    trick: [{ player: 1, card: 14 }, { player: 2, card: Z }, { player: 3, card: 15 }],
    leader: 1, bids: [0, 0, 0, 0], won: [0, 0, 0, 0], round: 2, played: 0, trump: null, settings: SETTINGS,
  });
  assert.deepEqual(solveMoves(sim), [{ card: Z3, points: 20 }, { card: N, points: -10 }]);
});

/** Player 0 is last to a trick with a wizard in it and must not win any trick. */
const DUMP_WIZARD = view({
  round: 2, hand: [Z, N], leader: 1,
  trick: [{ player: 1, card: cardId("hearts", 5) }, { player: 2, card: Z2 }, { player: 3, card: cardId("hearts", 6) }],
});
/** The same with the trump ace: get rid of it under the wizard. */
const DUMP_ACE = view({
  round: 2, hand: [cardId("spades", 14), cardId("clubs", 2)], leader: 1, trump: "spades",
  trick: [{ player: 1, card: cardId("hearts", 5) }, { player: 2, card: Z2 }, { player: 3, card: cardId("hearts", 6) }],
});

test("all four variants find the only right card in clear endings, and play only allowed cards", () => {
  for (const algorithm of VARIANTS) {
    assert.equal(decideCard(DUMP_WIZARD, searcher(algorithm, 400), 1), Z, algorithm);
    assert.equal(decideCard(DUMP_ACE, searcher(algorithm, 400), 1), cardId("spades", 14), algorithm);
    // decideCard is checked against the rules inside botAction; a small budget is enough for that.
    const profiles = [0, 1, 2, 3].map(() => {
      const profile = searcher(algorithm, 12, { inference: "voids+bids" });
      profile.bid.method = "heuristic";
      return profile;
    });
    playRounds(25, profiles, { wizardLead: algorithm < "C" ? "nextSuit" : "free" });
  }
});

test("variant D builds a tree of several levels", () => {
  const depth = (node) => (node.children.size ? 1 + Math.max(...[...node.children.values()].map(depth)) : 0);
  const position = view({ round: 3, hand: [cardId("spades", 14), cardId("hearts", 2), Z], bids: [1, 1, 1, 0] });
  assert.ok(depth(searchTree(position, searcher("D", 500), createRng(1))) >= 3);
});

test("bidding by simulation: four wizards bid 4, four jesters bid 0", () => {
  const profile = searcher("B", 2000);
  const open = { round: 4, bids: [null, null, null, null], trump: "hearts", dealer: 3 };
  assert.equal(decideBid(view({ ...open, hand: [52, 53, 54, 55] }), profile, 1), 4);
  assert.equal(decideBid(view({ ...open, hand: [56, 57, 58, 59] }), profile, 1), 0);
});

/** The first card decision of a round with more than one choice. */
function decisionIn(round, seed) {
  let state = createGame({ ...DEFAULT_SETTINGS, rounds: 15 }, seed);
  while (!(state.round === round && state.phase === "PLAY")) state = apply(state, placeholderAction(state));
  const player = currentPlayer(state);
  return [playerView(state, player), botSeed(state, player, "card")];
}

test("the same seed and budget give the same decision in every variant", () => {
  for (const algorithm of VARIANTS) {
    for (const [round, seed] of [[3, 2], [8, 4]]) {
      const [position, botRandom] = decisionIn(round, seed);
      const profile = searcher(algorithm, 150);
      assert.equal(decideCard(position, profile, botRandom), decideCard(position, profile, botRandom), algorithm);
    }
  }
});

test("an expert move in round 15 stays within a generous time (measured values are printed)", (t) => {
  const [position, seed] = decisionIn(15, 1);
  for (const algorithm of VARIANTS) {
    const start = performance.now();
    decideCard(position, searcher(algorithm, 4000), seed);
    const ms = performance.now() - start;
    t.diagnostic(`variant ${algorithm}: ${ms.toFixed(0)} ms for 4000 rollouts`);
    assert.ok(ms < 8000, `variant ${algorithm}: ${ms} ms`);
  }
});

test("without a worker the client runs the bot directly", async () => {
  const client = createBotClient({ useWorker: false });
  assert.equal(await client.decide("card", DUMP_WIZARD, searcher("B", 100), 1), Z);
});

test("a worker that never reports is given up and the bot runs directly", async () => {
  let terminated = 0;
  const real = globalThis.Worker;
  globalThis.Worker = /** @type {any} */ (class {
    addEventListener() {}
    postMessage() {}
    terminate() { terminated++; }
  });
  try {
    const client = createBotClient({ useWorker: true, startTimeout: 20 });
    assert.equal(await client.decide("card", DUMP_WIZARD, searcher("B", 100), 1), Z);
    assert.equal(terminated, 1);
  } finally {
    globalThis.Worker = real;
  }
});

test("the client keeps a decision back for the set bot speed", async () => {
  const client = createBotClient({ useWorker: false, delay: () => 80 });
  const start = performance.now();
  await client.decide("card", DUMP_WIZARD, searcher("B", 20), 1);
  assert.ok(performance.now() - start >= 75);
});
