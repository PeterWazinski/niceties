/** Variant D: single-observer information set Monte Carlo tree search (Cowling et al. 2012). */
/** @import { BotView, CardId, Profile } from "../../types" */
/** @import { createRng } from "../../rng.js" */
import { distinctMoves, JESTER, playCard, toMove, WIZARD } from "./sim.js";
import { rollout } from "./rollout.js";
import { reward } from "./evaluate.js";
import { repeat, worldSampler } from "./world.js";

/**
 * One node per sequence of moves; wizards count as the same move, and so do jesters.
 * `value` and `weight` are seen by the player who made the move into the node.
 * @typedef {{ tries: number, available: number, weight: number, value: number, children: Map<number, Node> }} Node
 */

/** @returns {Node} */
const createNode = () => ({ tries: 0, available: 0, weight: 0, value: 0, children: new Map() });

/** @param {CardId} card */
const moveKey = (card) => (WIZARD[card] ? 60 : JESTER[card] ? 61 : card);

/** Builds the tree; exported for the test of its depth. @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng */
export function searchTree(view, profile, rng) {
  const sample = worldSampler(view, profile, rng);
  const root = createNode();
  repeat(profile, () => {
    const { sim, weight } = sample();
    /** @type {{ node: Node, player: number }[]} */
    const path = [];
    let node = root;
    let expanded = false;
    while (sim.left > 0 && !expanded) {
      const player = toMove(sim);
      const moves = distinctMoves(sim);
      const untried = moves.filter((card) => !node.children.has(moveKey(card)));
      for (const card of moves) {
        const child = node.children.get(moveKey(card));
        if (child) child.available++;
      }
      let card;
      if (untried.length) {
        card = untried[rng.int(untried.length)];
        node.children.set(moveKey(card), { ...createNode(), available: 1 });
        expanded = true;
      } else {
        card = select(node, moves, profile.play.exploration);
      }
      node = /** @type {Node} */ (node.children.get(moveKey(card)));
      path.push({ node, player });
      playCard(sim, card);
    }
    rollout(sim);
    for (const step of path) {
      step.node.tries++;
      step.node.weight += weight;
      step.node.value += weight * reward(sim, step.player, profile.play.reward);
    }
  });
  return root;
}

/** @param {Node} node @param {CardId[]} moves all already in the tree @param {number} exploration */
function select(node, moves, exploration) {
  let best = moves[0];
  let bestScore = -Infinity;
  for (const card of moves) {
    const child = /** @type {Node} */ (node.children.get(moveKey(card)));
    const score = child.value / child.weight + exploration * Math.sqrt(Math.log(child.available) / child.tries);
    if (score > bestScore) [best, bestScore] = [card, score];
  }
  return best;
}

/** @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng @returns {CardId} */
export function ismcts(view, profile, rng) {
  const root = searchTree(view, profile, rng);
  const { sim } = worldSampler(view, profile, rng)();
  const tries = (/** @type {CardId} */ card) => root.children.get(moveKey(card))?.tries ?? 0;
  return distinctMoves(sim).reduce((best, card) => (tries(card) > tries(best) ? card : best));
}
