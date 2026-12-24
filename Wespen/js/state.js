/** The course of a game as a state machine (PRD 3, 7). No DOM, no timers. */
/** @import { Action, Card, GameState, Level, PlayerId } from "./types" */
import { sumStings } from "./cards.js";
import { HAND_SIZE, HUMAN, PLAYERS } from "./config.js";
import { deal } from "./deal.js";
import { createRng } from "./rng.js";
import { isFull, targetRow } from "./rules.js";
import { isOver } from "./scoring.js";

export class IllegalActionError extends Error {}

/** @param {boolean} condition @param {string} message @returns {asserts condition} */
function require(condition, message) {
  if (!condition) throw new IllegalActionError(message);
}

/** A new game in phase DEAL. @param {number} seed @param {number} [players] @param {Level} [level] @returns {GameState} */
export function createGame(seed, players = PLAYERS, level = "medium") {
  const each = (/** @type {() => any} */ make) => Array.from({ length: players }, make);
  return {
    version: 1,
    seed,
    level,
    rng: createRng(seed).getState(),
    phase: "DEAL",
    round: 1,
    turn: 1,
    hands: each(() => []),
    rows: [],
    chosen: each(() => null),
    queue: [],
    played: [],
    nests: each(() => []),
    history: [],
    totals: each(() => 0),
    event: null,
  };
}

/** Players whose decision is awaited; empty if only "next" (or nothing) can happen. @param {GameState} state @returns {PlayerId[]} */
export function waitingFor(state) {
  if (state.phase === "CHOOSE") return state.chosen.flatMap((card, player) => (card === null ? [player] : []));
  return state.phase === "CHOOSE_ROW" ? [state.queue[0].player] : [];
}

/**
 * Returns the state after the action. An action that is not allowed throws `IllegalActionError`;
 * the given state is never changed.
 * @param {GameState} state @param {Action} action @returns {GameState}
 */
export function apply(state, action) {
  const next = structuredClone(state);
  if (action.type === "choose") choose(next, action.player, action.card);
  else if (action.type === "chooseRow") chooseRow(next, action.player, action.row);
  else advance(next);
  return next;
}

/** @param {GameState} state changed in place @param {PlayerId} player @param {Card} card */
function choose(state, player, card) {
  require(state.phase === "CHOOSE", `no card can be chosen in phase ${state.phase}`);
  require(state.chosen[player] === null, `player ${player} has chosen already`);
  require(state.hands[player].includes(card), `player ${player} does not hold ${card}`);
  state.chosen[player] = card;
  if (state.chosen.some((other) => other === null)) return;
  // Everybody has chosen: the cards leave the hands and are revealed.
  state.played = state.chosen.map((chosen, i) => ({ player: i, card: /** @type {Card} */ (chosen) }))
    .sort((a, b) => a.card - b.card);
  state.queue = [...state.played];
  state.hands = state.hands.map((hand, i) => hand.filter((other) => other !== state.chosen[i]));
  state.chosen = state.chosen.map(() => null);
  state.event = null;
  state.phase = "PLACE";
}

/** @param {GameState} state @param {PlayerId} player @param {number} row */
function chooseRow(state, player, row) {
  require(state.phase === "CHOOSE_ROW", `no row can be chosen in phase ${state.phase}`);
  require(state.queue[0].player === player, `it is not up to player ${player} to choose a row`);
  require(row in state.rows, `there is no row ${row}`);
  take(state, row, "low");
}

/** @param {GameState} state */
function advance(state) {
  if (state.phase === "DEAL") startRound(state);
  else if (state.phase === "PLACE") place(state);
  else if (state.phase === "ROUND_DONE") {
    if (isOver(state.totals)) {
      state.phase = "GAME_OVER";
    } else {
      state.round++;
      startRound(state);
    }
  } else require(false, `"next" is not possible in phase ${state.phase}`);
}

/** @param {GameState} state */
function startRound(state) {
  const rng = createRng(state.rng);
  const { hands, rows } = deal(rng, state.hands.length);
  Object.assign(state, {
    rng: rng.getState(),
    phase: "CHOOSE",
    turn: 1,
    hands,
    rows,
    chosen: hands.map(() => null),
    queue: [],
    played: [],
    nests: hands.map(() => []),
    event: null,
  });
}

/** Places the lowest card that is left, or waits for its player to choose a row. @param {GameState} state */
function place(state) {
  const [{ player, card }] = state.queue;
  const row = targetRow(state.rows, card);
  if (row < 0) {
    state.phase = "CHOOSE_ROW";
  } else if (isFull(state.rows[row])) {
    take(state, row, "full");
  } else {
    state.rows[row].push(card);
    placed(state, { player, card, row, kind: "add", taken: [], stings: 0 });
  }
}

/** The player of the next card takes a row, and the card starts it again. @param {GameState} state @param {number} row @param {"full" | "low"} kind */
function take(state, row, kind) {
  const [{ player, card }] = state.queue;
  const taken = state.rows[row];
  state.nests[player].push(...taken);
  state.rows[row] = [card];
  placed(state, { player, card, row, kind, taken, stings: sumStings(taken) });
}

/** @param {GameState} state @param {NonNullable<GameState["event"]>} event */
function placed(state, event) {
  state.event = event;
  state.queue.shift();
  if (state.queue.length) {
    state.phase = "PLACE";
  } else if (state.turn < HAND_SIZE) {
    state.turn++;
    state.phase = "CHOOSE";
  } else {
    const stings = state.nests.map(sumStings);
    state.history.push(stings);
    state.totals = state.totals.map((total, i) => total + stings[i]);
    state.phase = "ROUND_DONE";
  }
}

/** Whether the human has done something in this game. @param {GameState} state */
export const hasBegun = (state) => state.round > 1 || state.turn > 1 || state.phase !== "CHOOSE" || state.chosen[HUMAN] !== null;

/** @param {GameState} state */
export const serialize = (state) => JSON.stringify(state);

/** @param {string} json as written by `serialize` @returns {GameState} */
export function restore(json) {
  const state = JSON.parse(json);
  if (state?.version !== 1) throw new Error("not a saved game");
  return state;
}
