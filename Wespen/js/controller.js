/** Runs a game: asks the human and the bots, and keeps the pace. */
/** @import { Action, Card, GameState, Language, Settings } from "./types" */
import { botSeed, decideCard, decideRow } from "./bots/bot.js";
import { playerView } from "./bots/view.js";
import { HUMAN, PACE } from "./config.js";
import { createDialogs } from "./dialogs.js";
import { deviceLanguage, playerName, translator } from "./i18n.js";
import { apply, createGame, waitingFor } from "./state.js";
import { createView } from "./view.js";

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {{ settings: Settings, saveSettings: (settings: Settings) => void, seed: number | null, instant?: boolean, auto?: boolean }} options
 *   `instant` (no pauses) and `auto` (a bot plays for the human) exist for tests
 */
export function createController({ settings, saveSettings, seed, instant = false, auto = false }) {
  /** @returns {Language} */
  const language = () => settings.language ?? deviceLanguage();
  const t = () => translator(language());
  const dialogs = createDialogs({ t });

  /** @type {GameState} */
  let state;
  /** Counts the games, so that the loop of an earlier game notices that it is over. */
  let game = 0;
  /** What the human is asked for now, and where the answer goes. @type {{ kind: "card" | "row", answer: (value: number) => void } | null} */
  let question = null;
  let status = () => "";

  const view = createView({
    onCard: (card) => question?.kind === "card" && question.answer(card),
    onRow: (row) => question?.kind === "row" && question.answer(row),
  });

  const render = () => view.render(state, { t: t(), status: status(), ask: question?.kind ?? null });

  /** @param {number} ms */
  const pause = (ms) => sleep(instant ? 0 : ms);

  /** @param {"card" | "row"} kind @param {() => string} text @returns {Promise<number>} */
  function askHuman(kind, text) {
    return new Promise((resolve) => {
      status = text;
      question = {
        kind,
        answer: (value) => {
          question = null;
          resolve(value);
        },
      };
      render();
    });
  }

  /** What happened with the last card, in words. */
  function eventText() {
    const event = state.event;
    if (!event) return "";
    const values = { name: playerName(event.player, t()), card: event.card, row: event.row + 1, n: event.stings };
    if (event.kind === "add") return t()("placing", values);
    return t()(event.player === HUMAN ? "youTake" : "takes", values);
  }

  /** @param {number} player @returns {Promise<Card>} */
  const cardFrom = async (player) => (player === HUMAN && !auto
    ? askHuman("card", () => t()("chooseCard"))
    : decideCard(playerView(state, player), botSeed(state, player)));

  /** @param {number} player @returns {Promise<number>} */
  async function rowFrom(player) {
    if (player === HUMAN && !auto) return askHuman("row", () => t()("chooseRow"));
    status = () => t()("botChooses", { name: playerName(player, t()) });
    render();
    await pause(PACE.place);
    return decideRow(playerView(state, player));
  }

  /** @param {number} id of the game this loop belongs to */
  async function run(id) {
    const current = () => id === game;
    /** @param {Action} action */
    const act = (action) => {
      if (current()) state = apply(state, action);
    };
    /** Shows a placed card until it has been seen. */
    const showEvent = async () => {
      if (!current()) return;
      status = eventText;
      render();
      await pause(PACE.place + (state.event?.taken.length ? PACE.take : 0));
    };

    while (current()) {
      if (state.phase === "CHOOSE") {
        // The bots decide first and without knowing the card of the human; their cards lie face down at once.
        for (const player of waitingFor(state).sort((a, b) => b - a)) act({ type: "choose", player, card: await cardFrom(player) });
        if (!current()) return;
        status = () => t()("revealed");
        render();
        await pause(PACE.reveal);
      } else if (state.phase === "PLACE") {
        act({ type: "next" });
        // A card that is too low is not placed yet.
        if (/** @type {GameState} */ (state).phase !== "CHOOSE_ROW") await showEvent();
      } else if (state.phase === "CHOOSE_ROW") {
        const [player] = waitingFor(state);
        act({ type: "chooseRow", player, row: await rowFrom(player) });
        await showEvent();
      } else if (state.phase === "ROUND_DONE") {
        if (!auto) await dialogs.roundOver(state);
        act({ type: "next" });
      } else if (state.phase === "GAME_OVER") {
        await dialogs.gameOver(state);
        if (current()) newGame();
        return;
      } else {
        act({ type: "next" });
      }
    }
  }

  /** @param {number} [wanted] seed */
  function newGame(wanted) {
    game++;
    question = null;
    dialogs.close();
    state = apply(createGame(wanted ?? crypto.getRandomValues(new Uint32Array(1))[0]), { type: "next" });
    run(game).catch((error) => console.error(error));
  }

  /** Texts that are not redrawn with the state. */
  function applyLanguage() {
    document.documentElement.lang = language();
    document.title = t()("title");
    for (const element of document.querySelectorAll("[data-text]")) {
      element.textContent = t()(/** @type {"title"} */ (element.getAttribute("data-text")));
    }
    for (const element of document.querySelectorAll("[data-label]")) {
      const label = t()(/** @type {"title"} */ (element.getAttribute("data-label")));
      element.setAttribute("aria-label", label);
      if (element.tagName === "BUTTON") element.setAttribute("title", label);
    }
    /** @type {HTMLElement} */ (document.getElementById("languageButton")).textContent = language() === "de" ? "EN" : "DE";
  }

  document.getElementById("languageButton")?.addEventListener("click", () => {
    settings.language = language() === "de" ? "en" : "de";
    saveSettings(settings);
    applyLanguage();
    render();
  });
  document.getElementById("newGameButton")?.addEventListener("click", async () => {
    if (await dialogs.confirmNewGame()) newGame();
  });

  applyLanguage();
  newGame(seed ?? undefined);

  return {
    get state() {
      return state;
    },
  };
}
