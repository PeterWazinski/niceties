/** The course of a game as a state machine (PRD 3, 6). No DOM, no timers. */
/** @import { Action, GameSettings, GameState, PlayerId } from "./types" */
import { deal } from "./deal.js";
import { createRng } from "./rng.js";
import { allowedBids, legalCards, trickWinner } from "./rules.js";
import { roundPoints } from "./scoring.js";
import { PLAYERS, SUITS } from "./config.js";

export class IllegalActionError extends Error {}

/**
 * A new game in phase DEAL. The settings are copied, so later changes apply to the next game.
 * @param {Omit<GameSettings, "headband"> & { headband?: boolean }} settings further properties are ignored
 * @param {number} seed
 * @returns {GameState}
 */
export function createGame(settings, seed) {
  const rng = createRng(seed);
  const dealer = rng.int(PLAYERS);
  const { rounds, level, dealerRule, wizardLead, headband = false } = settings;
  return {
    version: 1,
    seed,
    rng: rng.getState(),
    settings: { rounds, level, dealerRule, wizardLead, headband },
    phase: "DEAL",
    round: 1,
    dealer,
    hands: [[], [], [], []],
    trumpCard: null,
    trump: null,
    bids: [null, null, null, null],
    leader: leftOf(dealer),
    trick: [],
    tricksWon: [0, 0, 0, 0],
    tricks: [],
    history: [],
    totals: [0, 0, 0, 0],
  };
}

/** The next player clockwise. @param {PlayerId} player */
const leftOf = (player) => (player + 1) % PLAYERS;

/**
 * Whose decision is awaited; null if only "next" (or nothing) can happen.
 * @param {GameState} state
 * @returns {PlayerId | null}
 */
export function currentPlayer(state) {
  switch (state.phase) {
    case "CHOOSE_TRUMP":
      return state.dealer;
    case "BID":
      return (leftOf(state.dealer) + state.bids.filter((bid) => bid !== null).length) % PLAYERS;
    case "PLAY":
      return (state.leader + state.trick.length) % PLAYERS;
    default:
      return null;
  }
}

/**
 * Returns the state after the action. An action that is not allowed throws
 * `IllegalActionError`; the given state is never changed.
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function apply(state, action) {
  const next = structuredClone(state);
  if (action.type === "next") {
    advance(next);
    return next;
  }
  const phase = { chooseTrump: "CHOOSE_TRUMP", bid: "BID", play: "PLAY" }[action.type];
  require(state.phase === phase, `"${action.type}" is not possible in phase ${state.phase}`);
  require(action.player === currentPlayer(state), `it is not the turn of player ${action.player}`);

  if (action.type === "chooseTrump") {
    require(SUITS.includes(action.suit), `unknown suit ${action.suit}`);
    next.trump = action.suit;
    next.phase = "BID";
  } else if (action.type === "bid") {
    require(allowedBids(state.round, state.bids, state.settings).includes(action.value), `bid ${action.value} is not allowed`);
    next.bids[action.player] = action.value;
    if (next.bids.every((bid) => bid !== null)) next.phase = "PLAY";
  } else {
    require(legalCards(state, action.player, state.settings).includes(action.card), `card ${action.card} is not allowed`);
    next.hands[action.player] = next.hands[action.player].filter((card) => card !== action.card);
    next.trick.push({ player: action.player, card: action.card });
    if (next.trick.length === PLAYERS) {
      // The winner is counted at once, the cards stay on the table until "next".
      next.tricksWon[trickWinner(next.trick, next.trump)]++;
      next.phase = "TRICK_DONE";
    }
  }
  return next;
}

/** @param {boolean} condition @param {string} message */
function require(condition, message) {
  if (!condition) throw new IllegalActionError(message);
}

/** @param {GameState} state changed in place */
function advance(state) {
  if (state.phase === "DEAL") {
    startRound(state);
  } else if (state.phase === "TRICK_DONE") {
    const winner = trickWinner(state.trick, state.trump);
    state.tricks.push({ plays: state.trick, winner });
    state.trick = [];
    state.leader = winner;
    if (state.tricks.length < state.round) state.phase = "PLAY";
    else scoreRound(state);
  } else if (state.phase === "ROUND_DONE") {
    if (state.round === state.settings.rounds) {
      state.phase = "GAME_OVER";
    } else {
      state.round++;
      state.dealer = leftOf(state.dealer);
      state.phase = "DEAL";
      startRound(state);
    }
  } else {
    require(false, `"next" is not possible in phase ${state.phase}`);
  }
}

/** @param {GameState} state */
function startRound(state) {
  const rng = createRng(state.rng);
  const { hands, trumpCard, trump, needsTrumpChoice } = deal(rng, state.round, state.settings.rounds);
  Object.assign(state, {
    rng: rng.getState(),
    hands,
    trumpCard,
    trump,
    bids: [null, null, null, null],
    leader: leftOf(state.dealer),
    trick: [],
    tricksWon: [0, 0, 0, 0],
    tricks: [],
    phase: needsTrumpChoice ? "CHOOSE_TRUMP" : "BID",
  });
}

/** @param {GameState} state */
function scoreRound(state) {
  const bids = state.bids.map((bid) => bid ?? 0);
  const points = bids.map((bid, player) => roundPoints(bid, state.tricksWon[player]));
  state.history.push({ round: state.round, bids, won: [...state.tricksWon], points });
  state.totals = state.totals.map((total, player) => total + points[player]);
  state.phase = "ROUND_DONE";
}

/** @param {GameState} state */
export const serialize = (state) => JSON.stringify(state);

/** @param {string} json as written by `serialize` @returns {GameState} */
export function restore(json) {
  const state = JSON.parse(json);
  if (state?.version !== 1) throw new Error("not a saved game");
  return state;
}
