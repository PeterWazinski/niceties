/** @import { BotView, GameState, PlayerId } from "../types" */

/** The part of the state that `player` is allowed to see. @param {GameState} state @param {PlayerId} player @returns {BotView} */
export function playerView(state, player) {
  return structuredClone({
    player,
    settings: state.settings,
    round: state.round,
    dealer: state.dealer,
    hand: state.hands[player],
    handSizes: state.hands.map((hand) => hand.length),
    trumpCard: state.trumpCard,
    trump: state.trump,
    bids: state.bids,
    leader: state.leader,
    trick: state.trick,
    tricksWon: state.tricksWon,
    tricks: state.tricks,
  });
}
