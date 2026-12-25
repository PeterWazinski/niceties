/** Runs a game: asks the human and the bots, and keeps the pace. */
/** @import { Action, GameState, Language, Settings } from "./types" */
import { createAnimator } from "./animation.js";
import { createBotClient } from "./bots/bot-client.js";
import { botSeed, decideRow } from "./bots/bot.js";
import { playerView } from "./bots/view.js";
import { HUMAN, INSTANT, PACES, SIMULATIONS } from "./config.js";
import { createDialogs } from "./dialogs.js";
import { deviceLanguage, playerName, translator } from "./i18n.js";
import { apply, createGame, hasBegun, waitingFor } from "./state.js";
import { createView } from "./view.js";

/** Taps closer together than this (ms) belong together: a double tap, or quick tapping while a turn is shown. */
const TAP_REST = 450;

/**
 * @param {{ settings: Settings, storage: ReturnType<typeof import("./storage.js").createStorage>, seed: number | null,
 *   instant?: boolean, auto?: boolean }} options
 *   a `seed` starts that game instead of the stored one; `instant` (no pauses) and `auto` (a bot plays for the human) exist for tests
 */
export function createController({ settings, storage, seed, instant = false, auto = false }) {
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
  let answeredAt = -Infinity;
  /** The last tap on the table that was no answer. */
  let idleTapAt = -Infinity;
  const pace = () => (instant ? INSTANT : PACES[settings.speed]);

  const view = createView({
    onCard: (card) => question?.kind === "card" && question.answer(card),
    onRow: (row) => question?.kind === "row" && question.answer(row),
  });

  /** The state on the table; during an animation the one before the card was placed. @type {GameState} */
  let shown;
  /** @param {GameState} what */
  function draw(what) {
    shown = what;
    view.render(what, { t: t(), status: status(), ask: question?.kind ?? null });
  }
  const render = () => draw(state);

  const client = createBotClient();
  const animator = createAnimator(view.pictureOf, dialogs.idle);

  /** @param {"card" | "row"} kind @param {() => string} text @returns {Promise<number>} */
  function askHuman(kind, text) {
    return new Promise((resolve) => {
      status = text;
      animator.resume();
      question = {
        kind,
        answer: (value) => {
          question = null;
          answeredAt = performance.now();
          view.answered(kind, value);
          resolve(value);
        },
      };
      render();
    });
  }

  /** Every change is saved at once, before it is shown. @param {GameState} next */
  function change(next) {
    state = next;
    storage.saveGame(state);
    if (state.phase === "GAME_OVER") storage.addResult(state);
  }

  /** What happens with the current card, in words. @param {boolean} taking the row is being taken */
  function eventText(taking) {
    const event = state.event;
    if (!event) return "";
    const values = { name: playerName(event.player, t()), card: event.card, row: event.row + 1, n: event.stings };
    if (!taking) return t()("placing", values);
    return t()(event.player === HUMAN ? "youTake" : "takes", values);
  }

  /** @param {number} player @returns {Promise<number>} */
  async function rowFrom(player) {
    if (player === HUMAN && !auto) return askHuman("row", () => t()("chooseRow"));
    status = () => t()("botChooses", { name: playerName(player, t()) });
    render();
    await animator.wait(pace().think);
    return decideRow(playerView(state, player));
  }

  /**
   * The bots think while the human chooses, from what they could see before. A bot's card lies face down as soon as it
   * has decided; the human need not wait for that.
   * @param {() => boolean} current @param {(action: Action) => void} act
   */
  async function everybodyChooses(current, act) {
    const start = state;
    const human = waitingFor(start).includes(HUMAN) && !auto;
    const bots = waitingFor(start).filter((player) => player !== HUMAN || auto).map(async (player) => {
      const card = await client.decide(playerView(start, player), SIMULATIONS[start.level], botSeed(start, player));
      act({ type: "choose", player, card });
      if (current() && question) render();
    });
    if (human) {
      const card = await askHuman("card", () => t()("chooseCard"));
      act({ type: "choose", player: HUMAN, card });
      if (current() && state.phase === "CHOOSE") view.say(t()("botsThink"));
    }
    await Promise.all(bots);
  }

  /** @param {number} id of the game this loop belongs to */
  async function run(id) {
    const current = () => id === game;
    /** @param {Action} action */
    const act = (action) => {
      if (current()) change(apply(state, action));
    };
    /**
     * Places a card: the state changes at once, the table follows with the animation.
     * @param {Action} action
     */
    const place = async (action) => {
      if (!current()) return;
      const next = apply(state, action);
      const event = next.event;
      // A card that is too low is not placed yet.
      if (next.phase === "CHOOSE_ROW" || !event) {
        change(next);
        return;
      }
      const before = state;
      change(next);
      status = () => eventText(event.kind === "low");
      draw(before);
      await animator.place(event, pace(), (step) => {
        if (event.kind !== "full" || (step !== "collect" && step !== "rest")) return;
        status = () => eventText(true);
        view.say(status());
      });
      if (!current()) return;
      status = () => eventText(event.kind !== "add");
      draw(state);
      animator.clear();
    };

    while (current()) {
      if (state.phase === "CHOOSE") {
        await everybodyChooses(current, act);
        if (!current()) return;
        await animator.reveal(() => {
          status = () => t()("revealed");
          if (current()) render();
        }, pace().flip);
        await animator.wait(pace().reveal);
      } else if (state.phase === "PLACE") {
        await place({ type: "next" });
      } else if (state.phase === "CHOOSE_ROW") {
        const [player] = waitingFor(state);
        await place({ type: "chooseRow", player, row: await rowFrom(player) });
      } else if (state.phase === "ROUND_DONE") {
        await dialogs.idle();
        if (!auto && current()) await dialogs.roundOver(state);
        act({ type: "next" });
      } else if (state.phase === "GAME_OVER") {
        await dialogs.idle();
        if (current()) await dialogs.gameOver(state);
        if (current()) newGame();
        return;
      } else {
        act({ type: "next" });
      }
    }
  }

  /** Ends whatever is running. */
  function stop() {
    game++;
    question = null;
    // A bot may still be busy with the old game.
    client.reset();
    animator.skip();
    animator.clear();
    dialogs.close();
  }

  const start = () => void run(game).catch((error) => console.error(error));

  /** @param {number} [wanted] seed */
  function newGame(wanted) {
    stop();
    change(apply(createGame(wanted ?? crypto.getRandomValues(new Uint32Array(1))[0], undefined, settings.level), { type: "next" }));
    start();
  }

  /** Takes up a stored game; asks first if the human has played in it. @param {GameState} stored */
  async function resumeGame(stored) {
    stop();
    state = stored;
    if (hasBegun(state) && state.phase !== "GAME_OVER") {
      render();
      if (!(await dialogs.resume(state))) return newGame();
    }
    start();
  }

  async function requestNewGame() {
    if (await dialogs.confirmNewGame()) newGame();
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
  }

  function applySettings() {
    applyLanguage();
    view.setCounter(settings.counter);
  }

  const openSettings = () => dialogs.settings({ ...settings, language: language() }, state.level, {
    change: (changes) => {
      Object.assign(settings, changes);
      storage.saveSettings(settings);
      applySettings();
      // The table changes under a running animation: end that first.
      animator.settle();
      draw(shown);
    },
    newGame: requestNewGame,
  });

  const openRules = () => dialogs.rules(language());

  document.getElementById("rulesButton")?.addEventListener("click", openRules);
  document.getElementById("settingsButton")?.addEventListener("click", openSettings);
  document.getElementById("progress")?.addEventListener("click", () => dialogs.scores(state));
  const table = /** @type {HTMLElement} */ (document.getElementById("app"));
  const onTable = (/** @type {Event} */ event) => !(/** @type {HTMLElement} */ (event.target).closest("nav, #progress"));
  // Someone who goes on tapping while the turn is shown does not mean the next question: taps count again after a short rest.
  table.addEventListener("click", (event) => {
    if (!onTable(event)) return;
    const now = performance.now();
    if (question && now - idleTapAt >= TAP_REST) return;
    idleTapAt = now;
    if (question) event.stopPropagation();
  }, { capture: true });
  // A tap on the table skips the rest of the turn, but not one on the hand, nor the tap that has just answered.
  table.addEventListener("click", (event) => {
    if (question || !onTable(event) || /** @type {HTMLElement} */ (event.target).closest("#hand")) return;
    if (performance.now() - answeredAt > TAP_REST) animator.skip();
  });
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || dialogs.isOpen()) return;
    const action = { n: requestNewGame, s: openSettings, h: openRules }[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    action();
  });
  // Boxes measured before the device was turned are of no use afterwards.
  window.addEventListener("resize", () => animator.settle());

  applySettings();
  const stored = seed === null ? storage.loadGame() : null;
  if (stored) resumeGame(stored);
  else newGame(seed ?? undefined);

  return {
    get state() {
      return state;
    },
  };
}
