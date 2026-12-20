import test from "node:test";
import assert from "node:assert/strict";
import { cardId } from "../../js/cards.js";
import { allowedBids, leadSuit, legalCards, trickWinner } from "../../js/rules.js";

const SUIT = { S: "spades", H: "hearts", D: "diamonds", C: "clubs" };
/** "H14" = ace of hearts, "Z" / "Z2" = wizards, "N" / "N2" = jesters. */
function id(name) {
  if (name[0] === "Z") return 52 + Number(name[1] ?? 1) - 1;
  if (name[0] === "N") return 56 + Number(name[1] ?? 1) - 1;
  return cardId(SUIT[name[0]], Number(name.slice(1)));
}
/** Players 0, 1, 2, … in the order of the cards. */
const trick = (cards) => cards.split(" ").filter(Boolean).map((name, player) => ({ player, card: id(name) }));
const nextSuit = { wizardLead: "nextSuit" };
const free = { wizardLead: "free" };

const LEAD = [
  // cards played, suit with "nextSuit", suit with "free"
  ["", null, null],
  ["H5", "hearts", "hearts"],
  ["N H5", "hearts", "hearts"],
  ["N N2 S3", "spades", "spades"],
  ["Z", null, null],
  ["Z H5", "hearts", null],
  ["Z N H5", "hearts", null],
  ["N Z H5", "hearts", null],
  ["H5 Z", "hearts", "hearts"],
  ["N Z2", null, null],
];

test("led suit in both variants of a led wizard", () => {
  for (const [cards, withNext, withFree] of LEAD) {
    assert.equal(leadSuit(trick(cards), nextSuit), withNext, `${cards} (nextSuit)`);
    assert.equal(leadSuit(trick(cards), free), withFree, `${cards} (free)`);
  }
});

test("following suit: the suit or a wizard or jester, anything without the suit", () => {
  const hand = ["H2", "H9", "S14", "Z", "N"].map(id);
  const legal = (cards, settings = nextSuit) => legalCards({ hands: [hand], trick: trick(cards) }, 0, settings);
  assert.deepEqual(legal(""), hand);
  assert.deepEqual(legal("H5"), ["H2", "H9", "Z", "N"].map(id));
  assert.deepEqual(legal("D5"), hand);
  assert.deepEqual(legal("N"), hand);
  assert.deepEqual(legal("Z2 S3"), ["S14", "Z", "N"].map(id));
  assert.deepEqual(legal("Z2 S3", free), hand);
});

test("trick winner", () => {
  const cases = [
    // cards, trump, winner, why
    ["H5 H9 H2 H3", null, 1, "highest of the led suit"],
    ["H5 S14 D14 C14", null, 0, "other suits do not win"],
    ["H14 S2 H3 H4", "spades", 1, "trump beats the led suit"],
    ["H14 S2 S9 H4", "spades", 2, "highest trump"],
    ["S14 Z H3 Z2", "spades", 1, "first wizard"],
    ["N H3 H9 D14", null, 2, "jester led, next suit card counts"],
    ["N N2 S2 S3", "hearts", 3, "two jesters first"],
    ["N N2 N3 N4", "hearts", 0, "only jesters: the first"],
    ["N Z H3 H4", "hearts", 1, "wizard after a jester"],
    ["H3 N D14 C2", null, 0, "jester never beats a suit card"],
    ["Z H9 S14 H2", "spades", 0, "led wizard beats trumps"],
  ];
  for (const [cards, trump, winner, why] of cases) {
    assert.equal(trickWinner(trick(cards), trump), winner, why);
  }
});

test("dealer rule locks one value for the last bidder only", () => {
  const on = { dealerRule: true };
  assert.deepEqual(allowedBids(3, [1, null, 1, 0], on), [0, 2, 3]);
  assert.deepEqual(allowedBids(3, [1, null, null, 1], on), [0, 1, 2, 3], "not the last bidder");
  assert.deepEqual(allowedBids(3, [2, null, 2, 1], on), [0, 1, 2, 3], "sum already too high");
  assert.deepEqual(allowedBids(3, [1, null, 1, 0], { dealerRule: false }), [0, 1, 2, 3]);
});
