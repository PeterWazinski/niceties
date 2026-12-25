/**
 * All dialogs; only one is open at a time. The game asks for the end of a round and of the game itself. Settings,
 * scores and questions may be opened at any time, and the game waits behind them (`idle`).
 */
/** @import { Card, GameState, Language, Level, RulesBlock, Settings } from "./types" */
/** @import { TextKey, Translate } from "./i18n.js" */
import { APP_VERSION, HAND_SIZE, HUMAN, LANGUAGE_OPTIONS, LEVEL_OPTIONS, SPEED_OPTIONS } from "./config.js";
import { sumStings } from "./cards.js";
import { cardSvg } from "./cardart.js";
import { cardName, playerName } from "./i18n.js";
import { RULES } from "./rules-text.js";
import { ranking } from "./scoring.js";
import { el } from "./view.js";

/** @param {{ t: () => Translate }} context */
export function createDialogs({ t }) {
  /** @type {HTMLDialogElement | null} */
  let open = null;
  /** The open dialog holds the game up. */
  let holding = false;
  /** @type {(() => void)[]} */
  let waiting = [];

  function close() {
    open?.remove();
    open = null;
    holding = false;
    // Another dialog may take over at once: only then see whether the game may go on.
    queueMicrotask(() => {
      if (holding) return;
      for (const go of waiting) go();
      waiting = [];
    });
  }

  /** @param {string} id @param {string} title @param {Node[]} content @param {boolean} holds @param {() => void} escape @param {Node[]} [beside] stands beside the title */
  function show(id, title, content, holds, escape, beside = []) {
    close();
    const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { id, "aria-labelledby": `${id}Title` },
      el("header", {}, el("h2", { id: `${id}Title` }, title), ...beside), ...content));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      escape();
    });
    document.body.append(dialog);
    open = dialog;
    holding = holds;
    dialog.showModal();
    return dialog;
  }

  /**
   * Waits for one of the buttons; the promise never ends if another dialog or `close` comes first.
   * @template T
   * @param {string} id @param {string} title @param {Node[]} content @param {[text: string, value: T][]} choices the first one is the main one
   * @param {{ holds?: boolean, escape?: number }} [options] `escape`: the choice that Escape means
   * @returns {Promise<T>}
   */
  function ask(id, title, content, choices, { holds = false, escape = choices.length - 1 } = {}) {
    return new Promise((resolve) => {
      const buttons = choices.map(([text, value], i) => {
        const button = el("button", { type: "button", class: i ? "action second" : "action" }, text);
        button.addEventListener("click", () => {
          close();
          resolve(value);
        });
        return button;
      });
      show(id, title, [...content, el("div", { class: "buttons" }, ...buttons)], holds, () => buttons[escape].click());
      buttons[0].focus();
    });
  }

  /** A sheet to look at or to change something: closed by ✕, Escape or a tap beside it. @param {string} id @param {string} title @param {Node[]} content */
  function sheet(id, title, content) {
    const button = el("button", { type: "button", class: "icon close", "aria-label": t()("close") }, "✕");
    button.addEventListener("click", close);
    const dialog = show(id, title, content, true, close, [button]);
    dialog.classList.add("sheet");
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      // A tap on the backdrop hits the dialog element too, but outside its box.
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
    });
    button.focus();
  }

  /** `**bold**` of the rules text. @param {string} text */
  const rich = (text) => text.split("**").map((part, i) => (i % 2 ? el("strong", {}, part) : part));

  /** @param {Card} card @param {boolean} [fresh] */
  function smallCard(card, fresh = false) {
    return el("img", { class: fresh ? "fresh" : "", src: "data:image/svg+xml," + encodeURIComponent(cardSvg(card, "row")), alt: cardName(card, t()), draggable: "false" });
  }

  /** @param {RulesBlock} block */
  function rulesBlock(block) {
    if (block.type === "p") return el("p", {}, ...rich(block.text));
    if (block.type === "cards") return el("div", { class: "cards" }, ...block.cards.map((card) => smallCard(card)));
    if (block.type === "example") {
      const tr = t();
      /** The four rows as one picture with a description. @param {Card[][]} rows @param {TextKey} title */
      const table = (rows, title) => el("div", {}, el("span", { class: "caption" }, tr(title)),
        el("div", { class: "rows", role: "img", "aria-label": rows.map((cards, i) => tr("rowCards", { row: i + 1, cards: cards.join(", ") })).join("; ") },
          ...rows.map((cards) => el("div", { class: "cards" }, ...cards.map((card) => smallCard(card, block.played.includes(card)))))));
      return el("div", { class: "example" }, table(block.before, "before"),
        el("div", {}, el("span", { class: "caption" }, tr("played")), el("div", { class: "rows" }, ...block.played.map((card) => smallCard(card, true)))),
        table(block.after, "after"));
    }
    return el(block.type, {}, ...block.items.map((item) => el("li", {}, ...rich(item))));
  }

  /** @param {GameState} state @param {boolean} places */
  function resultTable(state, places) {
    const tr = t();
    const last = state.history[state.history.length - 1];
    const head = [places ? tr("place") : "", tr("name"), tr("thisRound"), tr("totalHead")].slice(places ? 0 : 1);
    return el("table", places ? { class: "places" } : {}, el("thead", {}, el("tr", {}, ...head.map((text) => el("th", { scope: "col" }, text)))),
      el("tbody", {}, ...ranking(state.totals).map(({ player, total, place }) => el("tr", player === HUMAN ? { class: "me" } : {},
        ...(places ? [el("td", {}, `${place}.`)] : []), el("th", { scope: "row" }, playerName(player, tr)),
        el("td", {}, `+${last[player]}`), el("td", {}, String(total))))));
  }

  /** Stings of all rounds, the running one last. @param {GameState} state */
  function historyTable(state) {
    const tr = t();
    /** @param {string} head @param {number[]} cells @param {string} [kind] */
    const line = (head, cells, kind = "") => el("tr", kind ? { class: kind } : {}, el("th", { scope: "row" }, head), ...cells.map((cell) => el("td", {}, String(cell))));
    const running = state.phase !== "ROUND_DONE" && state.phase !== "GAME_OVER";
    return el("table", { class: "history" },
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, tr("roundShort")), ...state.totals.map((_, player) => el("th", { scope: "col" }, playerName(player, tr))))),
      el("tbody", {}, ...state.history.map((stings, i) => line(String(i + 1), stings)),
        ...(running ? [line(`${state.round} (${tr("running")})`, state.nests.map(sumStings), "running")] : [])),
      el("tfoot", {}, line(tr("sum"), state.totals, "me")));
  }

  /**
   * A row of radio buttons that look like one switch.
   * @template {string} T
   * @param {TextKey} name @param {[value: T, text: string][]} options @param {T} current @param {(value: T) => void} pick
   */
  function choice(name, options, current, pick) {
    return el("fieldset", { class: "choice" }, el("legend", {}, t()(name)), el("div", {}, ...options.map(([value, text]) => {
      const input = /** @type {HTMLInputElement} */ (el("input", { type: "radio", name, value }));
      input.checked = value === current;
      input.addEventListener("change", () => pick(value));
      return el("label", {}, input, el("span", {}, text));
    })));
  }

  /**
   * @param {Settings} settings @param {Level} running level of the running game
   * @param {{ change: (changes: Partial<Settings>) => void, newGame: () => void }} actions
   */
  function settingsSheet(settings, running, actions) {
    const tr = t();
    /** @param {Partial<Settings>} changes */
    const change = (changes) => {
      Object.assign(settings, changes);
      actions.change(changes);
    };
    const note = el("p", { class: "note", role: "status" });
    const showNote = () => (note.textContent = settings.level === running ? "" : tr("levelNote", { level: tr(running) }));
    showNote();
    const counter = /** @type {HTMLInputElement} */ (el("input", { type: "checkbox", role: "switch", name: "counter" }));
    counter.checked = settings.counter;
    counter.addEventListener("change", () => change({ counter: counter.checked }));
    const newGame = el("button", { type: "button", class: "action second" }, tr("newGame"));
    newGame.addEventListener("click", actions.newGame);
    sheet("settingsDialog", tr("settings"), [
      choice("level", LEVEL_OPTIONS.map((level) => [level, tr(level)]), settings.level, (level) => {
        change({ level });
        showNote();
      }),
      note,
      choice("speed", SPEED_OPTIONS.map((speed) => [speed, tr(speed)]), settings.speed, (speed) => change({ speed })),
      choice("language", LANGUAGE_OPTIONS.map((code) => [code, code === "de" ? "Deutsch" : "English"]), settings.language ?? "de", (code) => {
        change({ language: code });
        // The sheet itself changes its language too.
        settingsSheet(settings, running, actions);
        /** @type {HTMLElement | null} */ (document.querySelector(`#settingsDialog input[value="${code}"]`))?.focus();
      }),
      el("label", { class: "switch" }, el("span", {}, tr("counter")), counter),
      el("div", { class: "buttons" }, newGame),
      el("details", {}, el("summary", {}, tr("credits")), el("p", {}, tr("creditDigits")), el("p", {}, tr("creditFont"))),
      el("p", { class: "version" }, tr("version", { n: APP_VERSION })),
    ]);
  }

  return {
    close,
    isOpen: () => open !== null,
    /** Ends when no dialog holds the game up. @returns {Promise<void>} */
    idle: () => (holding ? new Promise((resolve) => waiting.push(resolve)) : Promise.resolve()),
    /** @param {GameState} state */
    roundOver: (state) => ask("roundDialog", t()("roundOver", { round: state.round }), [resultTable(state, false)], [[t()("next"), true]]),
    /** @param {GameState} state */
    gameOver: (state) => ask("gameDialog", t()("gameOver"), [resultTable(state, true)], [[t()("newGame"), true]]),
    /** @returns {Promise<boolean>} */
    confirmNewGame: () => ask("newGameDialog", t()("newGame"), [el("p", {}, t()("newGameQuestion"))],
      /** @type {[string, boolean][]} */ ([[t()("newGame"), true], [t()("cancel"), false]]), { holds: true }),
    /** @param {GameState} state @returns {Promise<boolean>} */
    resume: (state) => ask("resumeDialog", t()("resumeTitle"), [el("p", {}, t()("resumeText", { round: state.round, turn: state.turn, of: HAND_SIZE }))],
      /** @type {[string, boolean][]} */ ([[t()("resume"), true], [t()("newGame"), false]]), { escape: 0 }),
    /** @param {GameState} state */
    scores: (state) => sheet("scoresDialog", t()("scoreTitle"), [historyTable(state)]),
    settings: settingsSheet,
    /** @param {Language} language */
    rules: (language) => sheet("rulesDialog", t()("rules"), RULES[language].map((section) =>
      el("section", {}, el("h3", {}, section.title), ...section.blocks.map(rulesBlock)))),
  };
}
