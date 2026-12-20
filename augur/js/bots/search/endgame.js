/** Variant C: with few cards left, every sampled world is solved exactly (PRD 4.6). */
/** @import { BotView, CardId, Profile } from "../../types" */
/** @import { createRng } from "../../rng.js" */
/** @import { Sim } from "./sim.js" */
import { cloneSim, distinctMoves, JESTER, playCard, toMove, WIZARD } from "./sim.js";
import { roundPoints } from "../../scoring.js";
import { repeat, worldSampler } from "./world.js";
import { pimc } from "./pimc.js";

/** More worlds add little once they are solved exactly. */
const MAX_WORLDS = 200;

/**
 * Points of all four players if everybody maximises their own points from here on, with all cards
 * open (max^n).
 * @param {Sim} sim
 * @param {Map<string, number[]>} [memo] transposition table for one world
 * @returns {number[]}
 */
export function solve(sim, memo = new Map()) {
  if (sim.left === 0) return sim.won.map((won, player) => roundPoints(sim.bids[player], won));
  const key = positionKey(sim);
  const known = memo.get(key);
  if (known) return known;

  const player = toMove(sim);
  /** @type {number[] | null} */
  let best = null;
  for (const card of distinctMoves(sim)) {
    const next = cloneSim(sim);
    playCard(next, card);
    const points = solve(next, memo);
    if (!best || points[player] > best[player]) best = points;
  }
  memo.set(key, /** @type {number[]} */ (best));
  return /** @type {number[]} */ (best);
}

/** All wizards are alike, and all jesters. @param {CardId} card */
const kind = (card) => (WIZARD[card] ? 60 : JESTER[card] ? 61 : card);

/** @param {Sim} sim */
function positionKey(sim) {
  const hands = sim.hands.map((hand) => hand.map(kind).sort((a, b) => a - b).join(".")).join("/");
  return `${hands}|${sim.trick.map(kind).join(".")}|${sim.leader}|${sim.won.join("")}`;
}

/**
 * Value of every own card in one world.
 * @param {Sim} sim the player to move is the searching one
 * @returns {{ card: CardId, points: number }[]}
 */
export function solveMoves(sim) {
  const player = toMove(sim);
  const memo = new Map();
  return distinctMoves(sim).map((card) => {
    const next = cloneSim(sim);
    playCard(next, card);
    return { card, points: solve(next, memo)[player] };
  });
}

/** @param {BotView} view @param {Profile} profile @param {ReturnType<typeof createRng>} rng @returns {CardId} */
export function endgame(view, profile, rng) {
  // Hands get smaller during a trick; the largest one decides about the depth of the search.
  if (Math.max(...view.handSizes) > profile.play.endgameCards) return pimc(view, profile, rng);

  const sample = worldSampler(view, profile, rng);
  /** @type {Map<CardId, number>} */
  const sums = new Map();
  repeat(profile, () => {
    const { sim, weight } = sample();
    for (const { card, points } of solveMoves(sim)) sums.set(card, (sums.get(card) ?? 0) + weight * points);
  }, Math.min(MAX_WORLDS, profile.play.rollouts));
  return [...sums].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}
