/** Samples the hidden hands: possible worlds that fit what the player has seen (PRD 4.4, 4.6). */
/** @import { BotView, CardId, PlayerId } from "../../types" */
/** @import { createRng } from "../../rng.js" */
import { CARDS, suitOf } from "../../cards.js";
import { leadSuit } from "../../rules.js";

/** All tricks of the round including the current one, with their leaders. @param {BotView} view */
const allTricks = (view) => [...view.tricks.map((trick) => trick.plays), view.trick];

/** Cards each player has played in this round. @param {BotView} view @returns {CardId[][]} */
export function playedCards(view) {
  /** @type {CardId[][]} */
  const played = [[], [], [], []];
  for (const plays of allTricks(view)) for (const play of plays) played[play.player].push(play.card);
  return played;
}

/** Suits each player is known not to hold: they played another suit although one had to be followed. @param {BotView} view */
export function knownVoids(view) {
  const voids = [new Set(), new Set(), new Set(), new Set()];
  for (const plays of allTricks(view)) {
    plays.forEach((play, i) => {
      const lead = leadSuit(plays.slice(0, i), view.settings);
      const suit = suitOf(play.card);
      if (lead && suit && suit !== lead) voids[play.player].add(lead);
    });
  }
  return voids;
}

/**
 * Deals the unseen cards to the other players. Every wizard and jester is a card of its own, so
 * opponents can hold one even if the player sees another.
 * @param {BotView} view
 * @param {ReturnType<typeof createRng>} rng
 * @param {boolean} useVoids
 * @returns {CardId[][]} hands of all four players
 */
export function determinize(view, rng, useVoids) {
  const seen = new Set([...view.hand, ...playedCards(view).flat()]);
  if (view.trumpCard !== null) seen.add(view.trumpCard);
  const unseen = CARDS.map((card) => card.id).filter((id) => !seen.has(id));
  const voids = useVoids ? knownVoids(view) : [new Set(), new Set(), new Set(), new Set()];

  for (let attempt = 0; attempt < 20; attempt++) {
    const hands = tryDeal(view, rng, unseen, voids);
    if (hands) return hands;
  }
  // Cannot happen with consistent voids; never leave a player without cards.
  return /** @type {CardId[][]} */ (tryDeal(view, rng, unseen, [new Set(), new Set(), new Set(), new Set()]));
}

/**
 * @param {BotView} view
 * @param {ReturnType<typeof createRng>} rng
 * @param {CardId[]} unseen
 * @param {Set<unknown>[]} voids
 * @returns {CardId[][] | null} null if the draw ran into a dead end
 */
function tryDeal(view, rng, unseen, voids) {
  const hands = view.handSizes.map((_, player) => (player === view.player ? [...view.hand] : []));
  /** @type {PlayerId[]} */
  const others = [0, 1, 2, 3].filter((player) => player !== view.player);
  const room = view.handSizes.map((size, player) => (player === view.player ? 0 : size));
  const needed = () => others.reduce((sum, player) => sum + room[player], 0);
  // The rest of the deck takes any card.
  let rest = unseen.length - needed();

  const cards = rng.shuffle([...unseen]);
  const holders = (/** @type {CardId} */ card) => others.filter((p) => !voids[p].has(suitOf(card))).length;
  // Cards that fewest players can hold go first.
  if (voids.some((set) => set.size)) cards.sort((a, b) => holders(a) - holders(b));

  for (const card of cards) {
    const open = others.filter((player) => room[player] > 0 && !voids[player].has(suitOf(card)));
    const total = open.reduce((sum, player) => sum + room[player], 0) + rest;
    if (total === 0) return null;
    let pick = rng.int(total);
    const player = open.find((p) => (pick -= room[p]) < 0);
    if (player === undefined) rest--;
    else {
      hands[player].push(card);
      room[player]--;
    }
  }
  return needed() === 0 ? hands : null;
}
