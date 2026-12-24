/** Dialogs. Plain for now: the end of a round and of the game, and the question before a new game. */
/** @import { GameState } from "./types" */
/** @import { Translate } from "./i18n.js" */
import { APP_VERSION, HUMAN } from "./config.js";
import { playerName } from "./i18n.js";
import { ranking } from "./scoring.js";
import { el } from "./view.js";

/** @param {{ t: () => Translate }} context */
export function createDialogs({ t }) {
  /** @type {HTMLDialogElement | null} */
  let open = null;

  function close() {
    open?.remove();
    open = null;
  }

  /**
   * Shows a dialog and waits for one of its buttons; the promise never ends if another dialog or `close` comes first.
   * @template T
   * @param {string} id @param {string} title @param {Node[]} content @param {[text: string, value: T][]} choices the first one is the main one
   * @returns {Promise<T>}
   */
  function ask(id, title, content, choices) {
    close();
    return new Promise((resolve) => {
      const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { id, "aria-labelledby": `${id}Title` },
        el("h2", { id: `${id}Title` }, title), ...content));
      const buttons = choices.map(([text, value], i) => {
        const button = el("button", { type: "button", class: i ? "action second" : "action" }, text);
        button.addEventListener("click", () => {
          close();
          resolve(value);
        });
        return button;
      });
      dialog.append(el("div", { class: "buttons" }, ...buttons));
      // Escape means the last choice, which changes nothing.
      dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        /** @type {HTMLElement} */ (buttons[buttons.length - 1]).click();
      });
      document.body.append(dialog);
      open = dialog;
      dialog.showModal();
      /** @type {HTMLElement} */ (buttons[0]).focus();
    });
  }

  /** @param {GameState} state @param {boolean} places */
  function table(state, places) {
    const tr = t();
    const last = state.history[state.history.length - 1];
    const head = [places ? tr("place") : "", tr("name"), tr("thisRound"), tr("totalHead")].slice(places ? 0 : 1);
    return el("table", places ? { class: "places" } : {}, el("thead", {}, el("tr", {}, ...head.map((text) => el("th", { scope: "col" }, text)))),
      el("tbody", {}, ...ranking(state.totals).map(({ player, total, place }) => el("tr", player === HUMAN ? { class: "me" } : {},
        ...(places ? [el("td", {}, `${place}.`)] : []), el("th", { scope: "row" }, playerName(player, tr)),
        el("td", {}, `+${last[player]}`), el("td", {}, String(total))))));
  }

  return {
    close,
    /** @param {GameState} state */
    roundOver: (state) => ask("roundDialog", t()("roundOver", { round: state.round }), [table(state, false)], [[t()("next"), true]]),
    /** @param {GameState} state */
    gameOver: (state) => ask("gameDialog", t()("gameOver"),
      [table(state, true), el("p", { class: "version" }, t()("version", { n: APP_VERSION }))], [[t()("newGame"), true]]),
    /** @returns {Promise<boolean>} */
    confirmNewGame: () => ask("newGameDialog", t()("newGame"), [el("p", {}, t()("newGameQuestion"))],
      /** @type {[string, boolean][]} */ ([[t()("newGame"), true], [t()("cancel"), false]])),
  };
}
