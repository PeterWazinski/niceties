/** @import { BotView, GameState, PlayerId } from "../types" */
import { headbandBidding } from "../rules.js";

/** The part of the state that `player` is allowed to see. @param {GameState} state @param {PlayerId} player @returns {BotView} */
export function playerView(state, player) {
  const hidden = headbandBidding(state);
  return structuredClone({
    player,
    settings: state.settings,
    round: state.round,
    dealer: state.dealer,
    // Forehead round: the others' cards are open, the own one is not.
    hand: hidden ? [] : state.hands[player],
    seen: state.hands.map((hand, other) => (hidden && other !== player ? hand : null)),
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
