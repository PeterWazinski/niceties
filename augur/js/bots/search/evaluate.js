/** What a finished round is worth to a player, between 0 and 1. */
/** @import { PlayerId } from "../../types" */
/** @import { Sim } from "./sim.js" */
import { roundPoints } from "../../scoring.js";

/** @param {Sim} sim a finished round @param {PlayerId} player @param {"binary" | "points"} mode */
export function reward(sim, player, mode) {
  const bid = sim.bids[player];
  const won = sim.won[player];
  if (mode === "binary") return bid === won ? 1 : 0;
  // From -10 per trick of the round up to the best possible hit.
  return (roundPoints(bid, won) + 10 * sim.round) / (20 + 20 * sim.round);
}
