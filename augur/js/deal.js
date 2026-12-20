/** Shuffling, dealing and the trump card (PRD 3.1, 3.3). */
/** @import { CardId, Suit } from "./types" */
/** @import { createRng } from "./rng.js" */
import { CARDS, isWizard, suitOf } from "./cards.js";
import { PLAYERS } from "./config.js";

/**
 * @param {ReturnType<typeof createRng>} rng
 * @param {number} round round n deals n cards to everybody
 * @param {number} rounds length of the game; its last round never has a trump
 * @returns {{ hands: CardId[][], trumpCard: CardId | null, trump: Suit | null, needsTrumpChoice: boolean }}
 */
export function deal(rng, round, rounds) {
  const deck = rng.shuffle(CARDS.map((card) => card.id));
  const hands = Array.from({ length: PLAYERS }, (_, player) =>
    deck.slice(player * round, (player + 1) * round).sort((a, b) => a - b));
  const trumpCard = round === rounds ? null : deck[PLAYERS * round] ?? null;
  return {
    hands,
    trumpCard,
    trump: trumpCard === null ? null : suitOf(trumpCard),
    needsTrumpChoice: trumpCard !== null && isWizard(trumpCard),
  };
}
