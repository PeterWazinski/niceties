import { expect } from "@playwright/test";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { legalCards } from "../../js/rules.js";
import { apply, createGame, currentPlayer } from "../../js/state.js";
import { botSeed, decide } from "../../js/bots/bot.js";
import { seatProfile } from "../../js/bots/profiles.js";
import { playerView } from "../../js/bots/view.js";
import { sortHand } from "../../js/view.js";

/** Beginner bots decide without search, so a game can be foreseen here exactly as the page plays it. */
export const address = (seed, more = "") => `?seed=${seed}&level=beginner&speed=instant&lang=de${more}`;

/**
 * The first game, seed by seed, that reaches a state for which `wanted` holds, if the human always
 * takes the first possibility offered (as `playOn` does).
 */
export function findGame(wanted, settings = {}) {
  for (let seed = 1; seed < 3000; seed++) {
    let state = createGame({ ...DEFAULT_SETTINGS, level: "beginner", rounds: 3, ...settings }, seed);
    while (state.phase !== "GAME_OVER") {
      if (wanted(state)) return { seed, state };
      const player = currentPlayer(state);
      if (player === null) {
        state = apply(state, { type: "next" });
        continue;
      }
      const kind = state.phase === "CHOOSE_TRUMP" ? "trump" : state.phase === "BID" ? "bid" : "card";
      let value;
      if (player !== 0) value = decide(kind, playerView(state, player), seatProfile("beginner", player), botSeed(state, player, kind));
      else if (kind === "trump") value = "spades";
      else if (kind === "bid") value = [0, 1, 2, 3].find((bid) => allowed(state, bid));
      else value = sortHand(legalCards(state, 0, state.settings))[0];
      state = apply(state, kind === "trump" ? { type: "chooseTrump", player, suit: value }
        : kind === "bid" ? { type: "bid", player, value } : { type: "play", player, card: value });
    }
  }
  throw new Error("no such game");
}

function allowed(state, value) {
  try {
    apply(state, { type: "bid", player: 0, value });
    return true;
  } catch {
    return false;
  }
}

/** The state of the game in the page. */
export const stateOf = (page) => page.evaluate(() => structuredClone(window.augur.state));

/**
 * Plays for the human in the page until `until` returns true: first allowed bid, spades as trump,
 * first playable card, "continue" after a round.
 */
export async function playOn(page, until) {
  const bid = page.locator("#bidDialog .choice:not(:disabled)").first();
  const trump = page.locator("#trumpDialog .choice").first();
  const card = page.locator("#hand button.playable").first();
  const next = page.locator("#roundDialog button");
  const over = page.locator("#gameOverDialog");
  for (;;) {
    await expect(bid.or(trump).or(card).or(next).or(over).first()).toBeAttached();
    if (await until(await stateOf(page))) return;
    if (await over.count()) throw new Error("the game is over");
    // Only one of these can be on the page at a time.
    for (const choice of [next, bid, trump, card]) {
      if (await choice.count()) {
        await choice.click();
        break;
      }
    }
  }
}

/** Errors that the page reports while the test runs. */
export function watchErrors(page) {
  /** @type {string[]} */
  const errors = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}
