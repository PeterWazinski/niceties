/** Variants A and B: UCB over the own cards, each try in a freshly sampled world. */
/** @import { BotView, CardId, Profile } from "../../types" */
/** @import { createRng } from "../../rng.js" */
import { cloneSim, distinctMoves, playCard } from "./sim.js";
import { rollout } from "./rollout.js";
import { reward } from "./evaluate.js";
import { repeat, worldSampler } from "./world.js";

/** @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng @returns {CardId} */
export function pimc(view, profile, rng) {
  const sample = worldSampler(view, profile, rng);
  const moves = distinctMoves(sample().sim);
  const arms = moves.map((card) => ({ card, tries: 0, weight: 0, value: 0 }));
  let total = 0;

  repeat(profile, () => {
    const arm = pick(arms, total, profile.play.exploration);
    const { sim, weight } = sample();
    const world = cloneSim(sim);
    playCard(world, arm.card);
    rollout(world);
    arm.tries++;
    arm.weight += weight;
    arm.value += weight * reward(world, view.player, profile.play.reward);
    total++;
  });

  return arms.reduce((best, arm) =>
    (arm.tries > best.tries || (arm.tries === best.tries && mean(arm) > mean(best)) ? arm : best)).card;
}

/** @param {{ weight: number, value: number }} arm */
const mean = (arm) => (arm.weight ? arm.value / arm.weight : 0);

/**
 * @param {{ card: CardId, tries: number, weight: number, value: number }[]} arms
 * @param {number} total
 * @param {number} exploration
 */
function pick(arms, total, exploration) {
  let best = arms[0];
  let bestScore = -Infinity;
  for (const arm of arms) {
    if (arm.tries === 0) return arm;
    const score = mean(arm) + exploration * Math.sqrt(Math.log(total) / arm.tries);
    if (score > bestScore) [best, bestScore] = [arm, score];
  }
  return best;
}
