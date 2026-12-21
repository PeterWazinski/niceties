import test from "node:test";
import assert from "node:assert/strict";
import { cardId } from "../../js/cards.js";
import { LEVEL_OPTIONS, WIZARD_LEAD_OPTIONS } from "../../js/config.js";
import { decideBid, decideTrump } from "../../js/bots/bot.js";
import { chooseTrumpByCount, handStrength } from "../../js/bots/heuristics.js";
import { LINEUPS, profileFor, seatProfile } from "../../js/bots/profiles.js";
import { playRounds } from "./bot-games.js";

const STYLES = ["cautious", "balanced", "aggressive"];
/** The heuristic side of a level; the search is tested in search.test.js. */
const heuristic = (level, style) => {
  const profile = profileFor(level, style);
  profile.bid.method = "heuristic";
  profile.play.method = "heuristic";
  return profile;
};

test("bots only make allowed moves and bids, for all levels, styles and rule variants", () => {
  for (const wizardLead of WIZARD_LEAD_OPTIONS) {
    for (const dealerRule of [true, false]) {
      for (const level of LEVEL_OPTIONS) {
        const profiles = [heuristic(level, "balanced"), ...STYLES.map((style) => heuristic(level, style))];
        // 4 variants x 3 levels x 84 = 1008 rounds
        playRounds(84, profiles, { wizardLead, dealerRule });
      }
    }
  }
});

test("the same seed gives the same decisions", () => {
  const profiles = [0, 1, 2, 3].map(() => heuristic("beginner", "balanced"));
  assert.deepEqual(playRounds(30, profiles), playRounds(30, profiles));
});

test("a cautious bot never bids more than an aggressive one with the same hand", () => {
  for (let seed = 0; seed < 200; seed++) {
    const hand = Array.from({ length: 8 }, (_, i) => (seed * 7 + i * 11) % 60);
    const view = {
      player: 1, settings: { dealerRule: false }, round: 8, hand, trump: "hearts", bids: [null, null, null, null],
    };
    const bid = (style) => decideBid(view, heuristic("intermediate", style), seed);
    assert.ok(bid("cautious") <= bid("balanced") && bid("balanced") <= bid("aggressive"), `seed ${seed}`);
  }
});

test("trump choice: most cards, then the higher ranks, then a fixed order", () => {
  const hand = (...cards) => cards.map(([suit, rank]) => cardId(suit, rank));
  assert.equal(chooseTrumpByCount(hand(["hearts", 2], ["hearts", 3], ["spades", 14])), "hearts");
  assert.equal(chooseTrumpByCount(hand(["hearts", 2], ["clubs", 14], ["spades", 13])), "clubs");
  assert.equal(chooseTrumpByCount(hand(["diamonds", 5], ["hearts", 5])), "hearts");
  assert.equal(chooseTrumpByCount([52, 56]), "spades");
  assert.equal(decideTrump({ hand: hand(["clubs", 4]) }, heuristic("expert", "balanced")), "clubs");
});

test("hand strength counts wizards, high cards and trumps", () => {
  assert.equal(handStrength([52, 53, 56], "hearts"), 2);
  assert.ok(handStrength([cardId("hearts", 14)], "hearts") > handStrength([cardId("spades", 14)], "hearts"));
});

test("every choice of opponents seats bots of fixed strength, all balanced", () => {
  const table = (setting) => [1, 2, 3].map((seat) => seatProfile(setting, seat));
  for (const [setting, levels] of Object.entries(LINEUPS)) {
    assert.deepEqual(table(setting).map((profile) => profile.level), [...levels]);
    assert.ok(table(setting).every((profile) => profile.play.style === "balanced"));
  }
  assert.deepEqual(LINEUPS.beginner, ["beginner", "beginner", "intermediate"]);
  assert.deepEqual(LINEUPS.intermediate, ["beginner", "intermediate", "expert"]);
  assert.deepEqual(LINEUPS.expert, ["expert", "expert", "expert"]);
});
