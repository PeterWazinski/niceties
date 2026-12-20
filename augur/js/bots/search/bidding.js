/** Bidding by simulation: play each possible bid in sampled worlds and keep the best (PRD 4.2). */
/** @import { BotView, Profile } from "../../types" */
/** @import { createRng } from "../../rng.js" */
import { allowedBids } from "../../rules.js";
import { roundPoints } from "../../scoring.js";
import { handStrength } from "../heuristics.js";
import { determinize } from "./determinize.js";
import { bidWeight } from "./inference.js";
import { cloneSim, createSim } from "./sim.js";
import { rollout } from "./rollout.js";
import { repeat } from "./world.js";

const MIN_WORLDS = 30;
const MAX_WORLDS = 400;
/** Points per trick that a style bias of 1 adds to higher bids. */
const BIAS_POINTS = 6;

/** @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng @returns {number} */
export function simulateBid(view, profile, rng) {
  const allowed = allowedBids(view.round, view.bids, view.settings);
  const weigh = profile.play.inference === "voids+bids" ? bidWeight(view) : null;
  const sums = allowed.map(() => 0);
  let weights = 0;
  const count = Math.max(MIN_WORLDS, Math.min(MAX_WORLDS, Math.floor(profile.play.rollouts / allowed.length)));
  const noise = (rng.next() * 2 - 1) * profile.bid.noise;

  repeat(profile, () => {
    const hands = determinize(view, rng, false);
    const weight = weigh ? weigh(hands) : 1;
    // Those who have not bid yet are assumed to bid by the strength of their hand.
    const bids = view.bids.map((bid, p) =>
      bid ?? Math.min(view.round, Math.round(handStrength(hands[p], view.trump))));
    const start = createSim({
      hands, trick: [], leader: view.leader, bids, won: [0, 0, 0, 0],
      round: view.round, played: 0, trump: view.trump, settings: view.settings,
    });
    weights += weight;
    // The same world for every possible bid, so that the values are comparable.
    allowed.forEach((bid, i) => {
      const world = cloneSim(start);
      world.bids = [...bids];
      world.bids[view.player] = bid;
      rollout(world);
      sums[i] += weight * roundPoints(bid, world.won[view.player]);
    });
  }, count);

  // The style (and a beginner's noise) tilts towards higher or lower bids by a few points per trick.
  const tilt = (profile.bid.bias + noise) * BIAS_POINTS;
  const value = (/** @type {number} */ i) => sums[i] / weights + tilt * allowed[i];
  let best = 0;
  for (let i = 1; i < allowed.length; i++) {
    if (value(i) > value(best)) best = i;
  }
  return allowed[best];
}
