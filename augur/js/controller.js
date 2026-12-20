/** Runs a game: asks the human and the bots in turn and keeps the pace (PRD 3, 5.1). */
/** @import { Action, GameState, Language, Settings } from "./types" */
import { BOT_DELAYS, HUMAN } from "./config.js";
import { legalCards, leadSuit } from "./rules.js";
import { apply, createGame, currentPlayer } from "./state.js";
import { botSeed } from "./bots/bot.js";
import { createBotClient } from "./bots/bot-client.js";
import { seatProfile } from "./bots/profiles.js";
import { playerView } from "./bots/view.js";
import { createDialogs } from "./dialogs.js";
import { deviceLanguage, translator } from "./i18n.js";
import { createView, playerName, SUIT_SIGNS } from "./view.js";

/** @param {number} ms */
const sleep = (ms) => (ms ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

/**
 * @param {{ settings: Settings, seed: number | null, storage: ReturnType<typeof import("./storage.js").createStorage>,
 *   instant?: boolean, auto?: boolean }} options
 *   a `seed` starts that game instead of the stored one; `instant` and `auto` (a bot plays for the
 *   human) exist for tests
 */
export function createController({ settings, seed, storage, instant = false, auto = false }) {
  const lang = () => /** @type {Language} */ (settings.language ?? deviceLanguage(navigator.language));
  const t = () => translator(lang());
  const delay = () => (instant ? 0 : BOT_DELAYS[settings.speed]);

  /** @type {GameState} */
  let state;
  /** Counts the games, so that a loop of an earlier game notices that it is over. */
  let game = 0;
  /** @type {(() => void)[]} */
  let waiting = [];
  /** @type {((card: number) => void) | null} */
  let chooseCard = null;
  let toastTimer = 0;
  const client = createBotClient({ delay });

  const view = createView(onCard);
  const dialogs = createDialogs({
    t, lang,
    onResume: () => {
      waiting.forEach((resolve) => resolve());
      waiting = [];
    },
  });
  const resumed = () =>
    (dialogs.paused ? new Promise((resolve) => waiting.push(() => resolve(undefined))) : Promise.resolve());

  /** @param {string} text */
  function toast(text) {
    const element = /** @type {HTMLElement} */ (document.getElementById("toast"));
    element.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (element.textContent = ""), 2500);
  }

  function status() {
    const tr = t();
    const player = currentPlayer(state);
    if (state.phase === "GAME_OVER") return tr("gameOver");
    if (state.phase === "ROUND_DONE") return tr("roundOver");
    if (player === null) return "";
    if (player !== HUMAN) return tr("thinking", { name: playerName(player, tr) });
    return tr(state.phase === "BID" ? "yourBid" : state.phase === "CHOOSE_TRUMP" ? "yourTrump" : "yourTurn");
  }

  function render() {
    view.render(state, { t: t(), lang: lang(), status: status(), turn: currentPlayer(state) });
  }

  /** Keys of the title bar buttons (see the keydown handler below). */
  const SHORTCUTS = /** @type {Record<string, string>} */ ({ settings: "S", rules: "H" });

  /** Texts that are not redrawn with the state. */
  function applyLanguage() {
    const tr = t();
    document.documentElement.lang = lang();
    for (const element of document.querySelectorAll("[data-text]")) {
      element.textContent = tr(/** @type {"round"} */ (element.getAttribute("data-text")));
    }
    for (const element of document.querySelectorAll("[data-label]")) {
      const label = tr(/** @type {"round"} */ (element.getAttribute("data-label")));
      element.setAttribute("aria-label", label);
      const key = SHORTCUTS[/** @type {string} */ (element.getAttribute("data-label"))];
      element.setAttribute("title", key ? `${label} (${key})` : label);
      if (key) element.setAttribute("aria-keyshortcuts", key);
    }
    const toggle = document.getElementById("languageButton");
    if (toggle) {
      toggle.textContent = lang();
      // The name has to contain what the button shows (WCAG 2.5.3).
      toggle.setAttribute("aria-label", `${tr("language")}: ${lang()}`);
    }
  }

  /** @param {number} card */
  function onCard(card) {
    if (!chooseCard || dialogs.paused) return;
    if (!legalCards(state, HUMAN, state.settings).includes(card)) {
      const suit = leadSuit(state.trick, state.settings);
      if (suit) toast(t()("mustFollow", { suit: `${SUIT_SIGNS[suit]} ${t()(suit)}` }));
      return;
    }
    chooseCard(card);
    chooseCard = null;
  }

  /** @returns {Promise<Action>} */
  async function humanAction() {
    if (state.phase === "CHOOSE_TRUMP") return { type: "chooseTrump", player: HUMAN, suit: await dialogs.trump() };
    if (state.phase === "BID") return { type: "bid", player: HUMAN, value: await dialogs.bid(state) };
    const card = /** @type {number} */ (await new Promise((resolve) => (chooseCard = resolve)));
    return { type: "play", player: HUMAN, card };
  }

  /** @param {number} player @returns {Promise<Action>} */
  async function botAction(player) {
    const decision = state.phase === "CHOOSE_TRUMP" ? "trump" : state.phase === "BID" ? "bid" : "card";
    const value = /** @type {any} */ (await client.decide(decision, playerView(state, player),
      seatProfile(state.settings.level, player), botSeed(state, player, decision)));
    if (decision === "trump") return { type: "chooseTrump", player, suit: value };
    return decision === "bid" ? { type: "bid", player, value } : { type: "play", player, card: value };
  }

  /** @param {number} id of the game this loop belongs to */
  async function run(id) {
    const current = () => id === game;
    while (current()) {
      render();
      if (state.phase === "GAME_OVER") {
        dialogs.gameOver(state, () => newGame());
        return;
      }
      /** @type {Action} */
      let action = { type: "next" };
      const player = currentPlayer(state);
      if (state.phase === "ROUND_DONE") {
        if (auto) await sleep(delay());
        else await dialogs.roundEnd(state);
      } else if (state.phase === "TRICK_DONE") {
        await sleep(delay());
        if (!current()) return;
        // The last trick of a round stays on the table behind the result.
        if (state.tricks.length + 1 < state.round) {
          view.sweep(winnerOfTrick());
          await sleep(instant ? 0 : 350);
        }
      } else if (player !== null) {
        action = player === HUMAN && !auto ? await humanAction() : await botAction(player);
      }
      await resumed();
      if (!current()) return;
      state = apply(state, action);
      storage.saveGame(state);
      if (state.phase === "GAME_OVER") storage.addResult(state);
    }
  }

  /** The finished trick is already counted in `tricksWon` but not yet among the tricks. */
  function winnerOfTrick() {
    return state.tricksWon.findIndex((won, p) => won > state.tricks.filter((trick) => trick.winner === p).length);
  }

  /** Ends whatever is running. */
  function stop() {
    game++;
    chooseCard = null;
    // A bot may still be busy with the old game.
    client.reset();
    dialogs.closeGame();
  }

  /** Plays on from the current state. */
  function start() {
    run(game).catch((error) => {
      console.error(error);
      toast(t()("botError"));
    });
  }

  /** @param {number} [wanted] seed */
  function newGame(wanted) {
    stop();
    const { rounds, level, dealerRule, wizardLead, headband } = settings;
    const next = wanted ?? crypto.getRandomValues(new Uint32Array(1))[0];
    state = createGame({ rounds, level, dealerRule, wizardLead, headband }, next);
    storage.saveGame(state);
    start();
  }

  /** Takes up a stored game; asks first if something has happened in it. @param {GameState} stored */
  function resumeGame(stored) {
    state = stored;
    const begun = state.history.length > 0 || state.bids.some((bid) => bid !== null);
    // The question is open before the game starts, so that no bot moves behind it.
    if (begun && state.phase !== "GAME_OVER") dialogs.resume(state, () => newGame());
    start();
  }

  /** Asks first while a game is running. */
  function requestNewGame() {
    if (state.phase === "GAME_OVER") newGame();
    else dialogs.confirmNewGame(() => newGame());
  }

  /** @param {Partial<Settings>} changes */
  function change(changes) {
    Object.assign(settings, changes);
    storage.saveSettings(settings);
    view.setTheme(settings.theme);
    applyLanguage();
    render();
    dialogs.refresh();
  }

  const openSettings = () => dialogs.settings({ ...settings, language: lang() }, {
    change,
    newGame: requestNewGame,
    explain: (section) => dialogs.help(state.settings, section),
  });
  const openHelp = () => dialogs.help(state.settings);

  const actions = /** @type {Record<string, () => void>} */ ({
    historyButton: () => dialogs.history(state),
    languageButton: () => change({ language: lang() === "de" ? "en" : "de" }),
    helpButton: openHelp,
    settingsButton: openSettings,
  });
  for (const [id, action] of Object.entries(actions)) document.getElementById(id)?.addEventListener("click", action);

  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || dialogs.paused) return;
    if (/** @type {HTMLElement} */ (event.target).tagName === "SELECT") return;
    const action = /** @type {Record<string, () => void>} */ ({ n: requestNewGame, s: openSettings, h: openHelp })[event.key.toLowerCase()];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  view.setTheme(settings.theme);
  applyLanguage();
  const stored = seed === null ? storage.loadGame() : null;
  if (stored) resumeGame(stored);
  else newGame(seed ?? undefined);

  return {
    get state() {
      return state;
    },
  };
}
