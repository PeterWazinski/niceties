/** Helper for the bot tests: plays rounds in which every seat is a bot. */
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { allowedBids, legalCards } from "../../js/rules.js";
import { apply, createGame, currentPlayer } from "../../js/state.js";
import { botSeed, decideBid, decideCard, decideTrump } from "../../js/bots/bot.js";
import { playerView } from "../../js/bots/view.js";

export function botAction(state, profiles) {
  const player = currentPlayer(state);
  if (player === null) return { type: "next" };
  const view = playerView(state, player);
  const profile = profiles[player];
  if (state.phase === "CHOOSE_TRUMP") return { type: "chooseTrump", player, suit: decideTrump(view, profile) };
  if (state.phase === "BID") {
    const value = decideBid(view, profile, botSeed(state, player, "bid"));
    assert.ok(allowedBids(state.round, state.bids, state.settings).includes(value), `bid ${value}`);
    return { type: "bid", player, value };
  }
  const card = decideCard(view, profile, botSeed(state, player, "card"));
  assert.ok(legalCards(state, player, state.settings).includes(card), `card ${card}`);
  return { type: "play", player, card };
}

/** Plays games until `count` rounds are finished; returns all actions. `apply` rejects illegal ones. */
export function playRounds(count, profiles, settings = {}) {
  const actions = [];
  for (let seed = 1, rounds = 0; rounds < count; seed++) {
    let state = createGame({ ...DEFAULT_SETTINGS, ...settings }, seed);
    while (state.phase !== "GAME_OVER" && rounds < count) {
      const action = botAction(state, profiles);
      actions.push(action);
      state = apply(state, action);
      if (state.phase === "ROUND_DONE") rounds++;
    }
  }
  return actions;
}
