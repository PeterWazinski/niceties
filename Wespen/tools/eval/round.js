/** One round between bots with the state machine of the game, for the simulator and its test. */
import { botSeed, decideCard, decideRow } from "../../js/bots/bot.js";
import { playerView } from "../../js/bots/view.js";
import { createRng } from "../../js/rng.js";
import { apply, createGame, waitingFor } from "../../js/state.js";

/**
 * @param {number[]} bots simulations of every bot; 0 = quick estimate, -1 = random cards
 * @param {number} seed @param {number} rotation moves the bots to other seats
 * @returns {number[]} stings in the order of `bots`
 */
export function playRound(bots, seed, rotation = 0) {
  const chance = createRng(seed ^ 0x5bd1e995);
  const botAt = (player) => (player + rotation) % bots.length;
  let state = apply(createGame(seed, bots.length), { type: "next" });
  while (state.phase !== "ROUND_DONE") {
    const [player] = waitingFor(state);
    if (player === undefined) state = apply(state, { type: "next" });
    else if (state.phase === "CHOOSE_ROW") state = apply(state, { type: "chooseRow", player, row: decideRow(playerView(state, player)) });
    else {
      const simulations = bots[botAt(player)];
      const hand = state.hands[player];
      const card = simulations < 0 ? hand[chance.int(hand.length)] : decideCard(playerView(state, player), simulations, botSeed(state, player));
      state = apply(state, { type: "choose", player, card });
    }
  }
  const stings = bots.map(() => 0);
  state.totals.forEach((total, player) => (stings[botAt(player)] = total));
  return stings;
}
