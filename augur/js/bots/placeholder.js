/** Stand-in bot for testing the course of a game; the real bots follow in phase 4. */
/** @import { Action, GameState } from "../types" */
import { allowedBids, legalCards } from "../rules.js";
import { currentPlayer } from "../state.js";
import { SUITS } from "../config.js";

/** The first allowed choice for whoever has to decide, otherwise "next". @param {GameState} state @returns {Action} */
export function placeholderAction(state) {
  const player = currentPlayer(state);
  if (player === null) return { type: "next" };
  if (state.phase === "CHOOSE_TRUMP") return { type: "chooseTrump", player, suit: SUITS[0] };
  if (state.phase === "BID") return { type: "bid", player, value: allowedBids(state.round, state.bids, state.settings)[0] };
  return { type: "play", player, card: legalCards(state, player, state.settings)[0] };
}
