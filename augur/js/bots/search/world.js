/** Sampling weighted worlds for a decision, as configured by the profile. */
/** @import { BotView, Profile } from "../../types" */
/** @import { createRng } from "../../rng.js" */
import { determinize } from "./determinize.js";
import { bidWeight } from "./inference.js";
import { createSim } from "./sim.js";

/**
 * @param {BotView} view at the moment of playing a card
 * @param {Profile} profile
 * @param {ReturnType<typeof createRng>} rng
 */
export function worldSampler(view, profile, rng) {
  const { inference } = profile.play;
  const weigh = inference === "voids+bids" ? bidWeight(view) : null;
  const bids = view.bids.map((bid) => bid ?? 0);
  return () => {
    const hands = determinize(view, rng, inference !== "none");
    return {
      weight: weigh ? weigh(hands) : 1,
      sim: createSim({
        hands, trick: view.trick, leader: view.leader, bids, won: view.tricksWon,
        round: view.round, played: view.tricks.length, trump: view.trump, settings: view.settings,
      }),
    };
  };
}

/**
 * Runs `step` until the rollout budget or the time limit is reached.
 * @param {Profile} profile
 * @param {() => void} step
 * @param {number} [count]
 */
export function repeat(profile, step, count = profile.play.rollouts) {
  const deadline = Date.now() + profile.play.timeLimitMs;
  for (let i = 0; i < count; i++) {
    step();
    if ((i & 15) === 15 && Date.now() > deadline) return;
  }
}
