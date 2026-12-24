/** @import { BotView, GameState, PlayerId } from "../types" */

/**
 * The part of the state that `player` may know. Hands of others and cards that still lie face down are left out:
 * only whether they exist can be seen at the table, and not even that matters to a bot.
 * @param {GameState} state @param {PlayerId} player @returns {BotView}
 */
export function playerView(state, player) {
  return structuredClone({
    player,
    turn: state.turn,
    hand: state.hands[player],
    handSizes: state.hands.map((hand) => hand.length),
    rows: state.rows,
    queue: state.queue,
    nests: state.nests,
    totals: state.totals,
  });
}
