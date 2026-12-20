/**
 * The rules of one round again, written for speed: the search plays millions of cards.
 * A test compares it with rules.js.
 */
/** @import { CardId, GameSettings, Play, PlayerId, Suit, WizardLead } from "../../types" */
import { CARDS } from "../../cards.js";
import { SUITS } from "../../config.js";

/** Suit index 0–3, or -1 for wizards and jesters. */
export const SUIT = Int8Array.from(CARDS, (card) => (card.kind === "suit" ? SUITS.indexOf(card.suit) : -1));
export const RANK = Uint8Array.from(CARDS, (card) => card.rank);
export const WIZARD = Uint8Array.from(CARDS, (card) => Number(card.kind === "wizard"));
export const JESTER = Uint8Array.from(CARDS, (card) => Number(card.kind === "jester"));

/** @param {Suit | null} suit */
export const suitIndex = (suit) => (suit === null ? -1 : SUITS.indexOf(suit));

/**
 * @typedef {object} Sim
 * @property {CardId[][]} hands
 * @property {CardId[]} trick cards of the current trick, in the order played
 * @property {PlayerId} leader
 * @property {number[]} bids
 * @property {number[]} won
 * @property {number} left tricks still to finish, the current one included
 * @property {number} round
 * @property {number} trump suit index, -1 without trump
 * @property {boolean} freeAfterWizard
 */

/** @param {Sim} sim @returns {Sim} */
export const cloneSim = (sim) => ({
  ...sim,
  hands: [sim.hands[0].slice(), sim.hands[1].slice(), sim.hands[2].slice(), sim.hands[3].slice()],
  trick: sim.trick.slice(),
  won: sim.won.slice(),
});

/** @param {Sim} sim */
export const toMove = (sim) => (sim.leader + sim.trick.length) & 3;

/** Suit index to follow, -1 if free. @param {Sim} sim */
export function leadOf(sim) {
  const { trick } = sim;
  for (let i = 0; i < trick.length; i++) {
    if (JESTER[trick[i]]) continue;
    if (WIZARD[trick[i]] && sim.freeAfterWizard) return -1;
    break;
  }
  for (let i = 0; i < trick.length; i++) if (SUIT[trick[i]] >= 0) return SUIT[trick[i]];
  return -1;
}

/** Legal cards of the player to move. @param {Sim} sim @returns {CardId[]} */
export function legalMoves(sim) {
  const hand = sim.hands[toMove(sim)];
  const lead = leadOf(sim);
  if (lead < 0) return hand;
  let follows = false;
  for (let i = 0; i < hand.length; i++) if (SUIT[hand[i]] === lead) { follows = true; break; }
  return follows ? hand.filter((card) => SUIT[card] === lead || SUIT[card] < 0) : hand;
}

/** Legal cards with only one wizard and one jester: the others are equivalent. @param {Sim} sim */
export function distinctMoves(sim) {
  let wizard = false;
  let jester = false;
  return legalMoves(sim).filter((card) => {
    if (WIZARD[card]) return wizard ? false : (wizard = true);
    if (JESTER[card]) return jester ? false : (jester = true);
    return true;
  });
}

/** Position of the winning card within the cards played. @param {readonly CardId[]} trick @param {number} trump */
export function winningIndex(trick, trump) {
  let best = 0;
  for (let i = 0; i < trick.length; i++) {
    const card = trick[i];
    if (WIZARD[card]) return i;
    if (SUIT[card] < 0) continue;
    const current = trick[best];
    // Anything with a suit beats a jester; otherwise a higher card of the same suit, or the first trump.
    if (SUIT[current] < 0 || (SUIT[card] === SUIT[current] ? RANK[card] > RANK[current] : SUIT[card] === trump)) {
      best = i;
    }
  }
  return best;
}

/** Plays a card of the player to move; a full trick is counted and cleared. Changes `sim`. @param {Sim} sim @param {CardId} card */
export function playCard(sim, card) {
  const hand = sim.hands[toMove(sim)];
  hand.splice(hand.indexOf(card), 1);
  sim.trick.push(card);
  if (sim.trick.length === 4) {
    const winner = (sim.leader + winningIndex(sim.trick, sim.trump)) & 3;
    sim.won[winner]++;
    sim.leader = winner;
    sim.trick.length = 0;
    sim.left--;
  }
}

/**
 * A position of one sampled world.
 * @param {object} position
 * @param {CardId[][]} position.hands
 * @param {readonly Play[]} position.trick
 * @param {PlayerId} position.leader
 * @param {readonly number[]} position.bids
 * @param {readonly number[]} position.won
 * @param {number} position.round
 * @param {number} position.played finished tricks
 * @param {Suit | null} position.trump
 * @param {GameSettings} position.settings
 * @returns {Sim}
 */
export function createSim({ hands, trick, leader, bids, won, round, played, trump, settings }) {
  return {
    hands: hands.map((hand) => [...hand]),
    trick: trick.map((play) => play.card),
    leader,
    bids: [...bids],
    won: [...won],
    left: round - played,
    round,
    trump: suitIndex(trump),
    freeAfterWizard: settings.wizardLead === "free",
  };
}
