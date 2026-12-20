/** Replays the games recorded from the Python app (phase 0) with Augur's rules. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { cardId } from "../../js/cards.js";
import { allowedBids, legalCards, trickWinner } from "../../js/rules.js";
import { roundPoints } from "../../js/scoring.js";

const dir = new URL("../fixtures/traces/", import.meta.url);
const games = readdirSync(dir).filter((name) => name.endsWith(".json"))
  .map((name) => ({ name, ...JSON.parse(readFileSync(new URL(name, dir), "utf8")) }));
// The Python app always lets the next suit card decide after a led wizard.
const settings = { wizardLead: "nextSuit", dealerRule: true };

test("all traces are complete", () => {
  assert.equal(games.length, 300);
  for (const game of games) {
    assert.equal(game.rounds.length, game.numRounds, game.name);
    for (const round of game.rounds) {
      assert.ok(round.hands.every((hand) => hand.length === round.round), game.name);
      assert.equal(round.bids.length, 4, game.name);
      assert.equal(round.tricks.length, round.round, game.name);
      if (round.round === game.numRounds) assert.equal(round.trump, null, game.name);
    }
  }
});

test("every recorded move is legal, every winner and score matches", () => {
  for (const game of games) {
    const totals = [0, 0, 0, 0];
    for (const round of game.rounds) {
      const where = `${game.name}, round ${round.round}`;
      // Python does not tell its wizards apart; hand out ids in the order they appear.
      const next = { wizard: 52, jester: 56 };
      const hands = round.hands.map((hand) =>
        hand.map((c) => (typeof c === "string" ? next[c]++ : cardId(c.suit, c.rank))));
      const take = (player, c) => hands[player].find((card) =>
        card === (typeof c === "string" ? card : cardId(c.suit, c.rank))
        && (typeof c !== "string" || (c === "wizard" ? card >= 52 && card < 56 : card >= 56)));

      const bids = [null, null, null, null];
      for (const { player, bid } of round.bids) {
        assert.ok(allowedBids(round.round, bids, settings).includes(bid), `${where}: bid`);
        bids[player] = bid;
      }

      const won = [0, 0, 0, 0];
      for (const recorded of round.tricks) {
        const trick = [];
        for (const { player, card: c } of recorded.plays) {
          const card = take(player, c);
          assert.notEqual(card, undefined, `${where}: card not in hand`);
          assert.ok(legalCards({ hands, trick }, player, settings).includes(card), `${where}: illegal card`);
          hands[player].splice(hands[player].indexOf(card), 1);
          trick.push({ player, card });
        }
        const winner = trickWinner(trick, round.trump);
        assert.equal(winner, recorded.winner, `${where}: winner`);
        won[winner]++;
      }

      const points = bids.map((bid, player) => roundPoints(bid, won[player]));
      assert.deepEqual(points, round.points, `${where}: points`);
      points.forEach((value, player) => (totals[player] += value));
      assert.deepEqual(totals, round.totals, `${where}: totals`);
    }
  }
});
