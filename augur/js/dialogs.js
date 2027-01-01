/**
 * All dialogs. Those of the game (bid, trump, results) lie on the table and leave the rest usable;
 * settings, help, history and questions are modal, and the game pauses while one is open.
 */
/** @import { GameState, GameSettings, Language, Settings, Suit } from "./types" */
/** @import { Translate } from "./view.js" */
import { allowedBids, headbandBidding } from "./rules.js";
import { ranking } from "./scoring.js";
import { APP_VERSION, HUMAN, RELEASE, LEVEL_OPTIONS, ROUND_OPTIONS, SPEED_OPTIONS, SUITS, THEME_OPTIONS, WIZARD_LEAD_OPTIONS } from "./config.js";
import { LINEUPS } from "./bots/profiles.js";
import { cardElement, el, playerName, SUIT_SIGNS } from "./view.js";
import { RULES } from "./rules-text.js";

/** @param {string} text @param {string} kind @param {() => void} click */
function button(text, kind, click) {
  const element = /** @type {HTMLButtonElement} */ (el("button", { type: "button", class: `action ${kind}` }, text));
  element.addEventListener("click", click);
  return element;
}

/** @param {(string | number)[][]} rows the first one is the head */
const table = ([head, ...rows]) => el("table", {},
  el("thead", {}, el("tr", {}, ...head.map((cell) => el("th", {}, String(cell))))),
  el("tbody", {}, ...rows.map((row) => el("tr", {}, ...row.map((cell) => el("td", {}, String(cell)))))));

/** `**bold**` and `*emphasis*` of the rules text. @param {string} text */
const rich = (text) => text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part) =>
  part.startsWith("**") ? el("strong", {}, part.slice(2, -2))
    : part.startsWith("*") ? el("em", {}, part.slice(1, -1)) : part);

/**
 * @param {{ t: () => Translate, lang: () => Language, onResume: () => void }} context
 */
export function createDialogs({ t, lang, onResume }) {
  const gameHost = /** @type {HTMLElement} */ (document.getElementById("gameDialog"));
  /** @type {Set<HTMLDialogElement>} */
  const modals = new Set();
  /** Draws the dialog of the game again, after a change of language. @type {(() => void) | null} */
  let redraw = null;

  /**
   * A dialog of the game: not modal, replaced by the next one.
   * @param {string} id @param {string} title @param {Node[]} content @param {string} [kind] a further class
   */
  function gameDialog(id, title, content, kind = "") {
    const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { id, class: `game ${kind}`.trim(), "aria-labelledby": `${id}Title` },
      el("h2", { id: `${id}Title` }, title), ...content));
    gameHost.replaceChildren(dialog);
    dialog.show();
    /** @type {HTMLButtonElement | null} */ (dialog.querySelector("button:not(:disabled)"))?.focus();
  }
  function closeGame() {
    redraw = null;
    gameHost.replaceChildren();
  }
  /** @param {() => void} draw */
  function show(draw) {
    redraw = draw;
    draw();
  }

  /** @param {HTMLDialogElement} dialog */
  function dismiss(dialog) {
    // The close event comes later; the game may go on at once.
    modals.delete(dialog);
    dialog.remove();
    if (!modals.size) onResume();
  }

  /** @param {string} id @param {string} title @param {Node[]} content */
  function modal(id, title, content) {
    const old = /** @type {HTMLDialogElement | null} */ (document.getElementById(id));
    if (old) dismiss(old);
    const close = button("✕", "icon", () => dismiss(dialog));
    close.setAttribute("aria-label", t()("close"));
    const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { id, class: "modal", "aria-labelledby": `${id}Title` },
      el("div", { class: "sheet" }, el("header", {}, el("h2", { id: `${id}Title` }, title), close), ...content)));
    // A tap outside the sheet hits the dialog element itself.
    dialog.addEventListener("click", (event) => event.target === dialog && dismiss(dialog));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      dismiss(dialog);
    });
    document.body.append(dialog);
    modals.add(dialog);
    dialog.showModal();
    return dialog;
  }

  /**
   * The players as they sit at the table, each with the bid, and the sum so far (PRD 3.4).
   * @param {GameState} state @param {Translate} tr
   */
  function bidTable(state, tr) {
    const sum = state.bids.reduce((/** @type {number} */ total, value) => total + (value ?? 0), 0);
    const bidders = state.bids.map((value, player) => {
      const name = el("span", { class: "who" }, playerName(player, tr));
      if (state.dealer === player) name.append(el("span", { class: "dealer" }, tr("dealer")));
      return el("div", { class: `bidder bidder${player}` }, name, el("b", {}, String(value ?? tr("none"))));
    });
    return [
      el("div", { class: "bid-table" }, ...bidders),
      el("p", { class: "bids-so-far" }, tr(sum === 1 ? "bidsSumOne" : "bidsSum", { n: sum })),
    ];
  }

  /** @param {GameState} state @returns {Promise<number>} */
  function bid(state) {
    const allowed = allowedBids(state.round, state.bids, state.settings);
    const values = Array.from({ length: state.round + 1 }, (_, i) => i);
    return new Promise((resolve) => show(() => {
      const tr = t();
      const choices = values.map((value) => {
        const choice = button(String(value), "choice", () => {
          closeGame();
          resolve(value);
        });
        choice.disabled = !allowed.includes(value);
        return choice;
      });
      // In the forehead round the window stays small, so that the open cards and the bids at the seats can be
      // seen (PRD 3.6); only the own dealer badge is hidden behind it.
      const forehead = headbandBidding(state);
      const intro = forehead ? [
        ...(state.dealer === HUMAN ? [el("p", {}, tr("bidDealer"))] : []),
        el("p", { class: "note" }, tr("headbandNote")),
      ] : bidTable(state, tr);
      gameDialog("bidDialog", forehead ? tr("bidTitle") : tr("bidTitleRound", { n: state.round }), [
        ...intro,
        el("div", { class: "choices" }, ...choices),
        ...values.filter((value) => !allowed.includes(value))
          .map((value) => el("p", { class: "note" }, tr("blocked", { value, round: state.round }))),
      ], forehead ? "" : "spread");
    }));
  }

  /** @returns {Promise<Suit>} */
  function trump() {
    return new Promise((resolve) => show(() => {
      const tr = t();
      gameDialog("trumpDialog", tr("yourTrump"), [
        el("p", {}, tr("trumpTitle")),
        el("div", { class: "choices" }, ...SUITS.map((suit) => button(`${SUIT_SIGNS[suit]} ${tr(suit)}`, "choice", () => {
          closeGame();
          resolve(suit);
        }))),
      ]);
    }));
  }

  /** @param {GameState} state @returns {Promise<void>} */
  function roundEnd(state) {
    const result = state.history[state.history.length - 1];
    return new Promise((resolve) => show(() => {
      const tr = t();
      gameDialog("roundDialog", tr("roundTitle", { n: result.round }), [
        table([[tr("player"), tr("bid"), tr("tricks"), tr("points"), tr("total")],
          ...[0, 1, 2, 3].map((p) => [playerName(p, tr), result.bids[p], result.won[p], result.points[p], state.totals[p]])]),
        button(tr("next"), "confirm", () => {
          closeGame();
          resolve();
        }),
      ]);
    }));
  }

  /** @param {GameState} state @param {() => void} again */
  function gameOver(state, again) {
    show(() => drawGameOver(state, again));
  }

  /** @param {GameState} state @param {() => void} again */
  function drawGameOver(state, again) {
    const tr = t();
    const places = ranking(state.totals);
    const winners = places.filter((place) => place.rank === 1).map((place) => place.player);
    // Everybody with the highest score has won.
    const names = new Intl.ListFormat(lang()).format(winners.map((p) => playerName(p, tr)));
    const headline = winners.length > 1 ? tr("winners", { names })
      : winners[0] === HUMAN ? tr("youWin") : tr("winner", { name: names });
    gameDialog("gameOverDialog", tr("gameOver"), [
      el("p", {}, headline),
      table([[tr("place"), tr("player"), tr("points")],
        ...places.map((place) => [place.rank, playerName(place.player, tr), place.score])]),
      button(tr("newGame"), "confirm", () => {
        closeGame();
        again();
      }),
    ]);
  }

  /** @param {GameState} state */
  function history(state) {
    const tr = t();
    const tricks = state.tricks.map((trick, i) => el("li", {},
      el("b", {}, `${i + 1}. ${tr("takes", { name: playerName(trick.winner, tr) })}`),
      el("div", { class: "history-trick" }, ...trick.plays.map((play) => el("figure", {},
        cardElement(play.card, lang(), tr), el("figcaption", {}, playerName(play.player, tr)))))));
    modal("historyDialog", tr("history"), [
      tricks.length ? el("ol", { class: "history" }, ...tricks) : el("p", {}, tr("historyEmpty")),
    ]);
  }

  /** The whole score table, opened from the score line of the portrait layout (PRD 5.2). */
  function scoreTable() {
    const table = /** @type {HTMLElement} */ (document.getElementById("score")?.cloneNode(true));
    table.removeAttribute("id");
    table.className = "score-full";
    modal("scoreDialog", t()("scoreTitle"), [table]);
  }

  /** @param {() => void} restart */
  function confirmNewGame(restart) {
    const tr = t();
    const dialog = modal("confirmDialog", tr("confirmTitle"), [
      el("p", {}, tr("confirmText")),
      el("div", { class: "buttons" },
        button(tr("resume"), "plain", () => dismiss(dialog)),
        button(tr("newGame"), "confirm", () => {
          restart();
          dismiss(dialog);
        })),
    ]);
  }

  /** @param {GameState} state @param {() => void} restart */
  function resume(state, restart) {
    const tr = t();
    const dialog = modal("resumeDialog", tr("resumeTitle"), [
      el("p", {}, tr("resumeText", { n: state.round, of: state.settings.rounds })),
      el("div", { class: "buttons" },
        button(tr("newGame"), "plain", () => {
          restart();
          dismiss(dialog);
        }),
        button(tr("resumeGame"), "confirm", () => dismiss(dialog))),
    ]);
    /** @type {HTMLElement | null} */ (dialog.querySelector(".confirm"))?.focus();
  }

  /**
   * @param {Settings} settings the current ones
   * @param {{ change: (changes: Partial<Settings>) => void, explain: (section: string) => void }} actions
   */
  function settingsDialog(settings, actions) {
    const tr = t();
    /**
     * @param {string} key @param {string} label @param {readonly (string | number)[]} options
     * @param {(option: any) => string} name @param {string | number} selected
     * @param {(value: string) => Partial<Settings>} toChange
     * @param {string} [section] of the rules, for the info button
     */
    const select = (key, label, options, name, selected, toChange, section) => {
      const element = /** @type {HTMLSelectElement} */ (el("select", { id: `set-${key}` },
        ...options.map((option) => el("option", { value: String(option) }, name(option)))));
      element.value = String(selected);
      element.addEventListener("change", () => {
        const changes = toChange(element.value);
        Object.assign(settings, changes);
        actions.change(changes);
        if (key === "level") lineup.textContent = lineupText();
        // Redraw in the new language.
        if (key === "language") settingsDialog(settings, actions);
      });
      const info = section ? button("ⓘ", "icon", () => actions.explain(section)) : el("span");
      if (section) info.setAttribute("aria-label", `${tr("explain")}: ${label}`);
      return el("div", { class: "setting" }, el("label", { for: `set-${key}` }, label), element, info);
    };
    const word = (/** @type {any} */ key) => tr(key);
    const choiceName = { beginner: "easy", intermediate: "medium", expert: "hard" };
    /** Who plays with the chosen opponents, e.g. "2× Anfänger · 1× Fortgeschritten". */
    const lineupText = () => LEVEL_OPTIONS
      .map((level) => ({ level, n: LINEUPS[settings.level].filter((bot) => bot === level).length }))
      .filter(({ n }) => n > 0).map(({ level, n }) => `${n}× ${tr(level)}`).join(" · ");
    const lineup = el("p", { class: "note lineup" }, lineupText());
    /** @param {"general" | "houseRules" | "bots"} name @param {HTMLElement[]} rows */
    const group = (name, ...rows) => el("section", { class: "group", "aria-labelledby": `group-${name}` },
      el("h3", { id: `group-${name}` }, tr(name)), ...rows);
    modal("settingsDialog", tr("settings"), [
      group("general",
        select("rounds", tr("rounds"), ROUND_OPTIONS, String, settings.rounds,
          (v) => ({ rounds: /** @type {Settings["rounds"]} */ (Number(v)) })),
        select("theme", tr("theme"), THEME_OPTIONS, word, settings.theme,
          (v) => ({ theme: /** @type {Settings["theme"]} */ (v) })),
        select("language", tr("language"), ["de", "en"], (v) => (v === "de" ? "Deutsch" : "English"), lang(),
          (v) => ({ language: /** @type {Language} */ (v) })),
      ),
      group("houseRules",
        select("dealerRule", tr("dealerRule"), ["on", "off"], word, settings.dealerRule ? "on" : "off",
          (v) => ({ dealerRule: v === "on" }), "dealerRule"),
        select("wizardLead", tr("wizardLead"), WIZARD_LEAD_OPTIONS, word, settings.wizardLead,
          (v) => ({ wizardLead: /** @type {Settings["wizardLead"]} */ (v) }), "wizardLead"),
        select("headband", tr("headband"), ["off", "on"], word, settings.headband ? "on" : "off",
          (v) => ({ headband: v === "on" }), "headband"),
      ),
      group("bots",
        select("level", tr("level"), LEVEL_OPTIONS, (v) => word(choiceName[/** @type {keyof typeof choiceName} */ (v)]), settings.level,
          (v) => ({ level: /** @type {Settings["level"]} */ (v) })),
        lineup,
        select("speed", tr("speed"), SPEED_OPTIONS, word, settings.speed,
          (v) => ({ speed: /** @type {Settings["speed"]} */ (v) })),
      ),
      el("p", { class: "note" }, tr("nextGame")),
      el("p", { class: "note" }, tr("keys")),
      el("section", { class: "credits" }, el("h3", {}, tr("credits")),
        el("p", {}, `${tr("creditsCards")} `,
          el("a", { href: "https://creativecommons.org/publicdomain/zero/1.0/", target: "_blank", rel: "noopener" }, "CC0 1.0"), ": ",
          el("a", { href: "https://www.me.uk/cards/", target: "_blank", rel: "noopener" }, "me.uk/cards")),
        el("p", {}, tr("creditsOwn"))),
      el("p", { class: "version" }, `Augur ${RELEASE} · Version ${APP_VERSION}`),
    ]);
  }

  /**
   * The rules with the settings of the running game.
   * @param {GameSettings} game
   * @param {string} [jumpTo] "wizardLead", "dealerRule" or "headband"
   */
  function help(game, jumpTo) {
    const tr = t();
    const active = [`wizardLead:${game.wizardLead}`, `dealerRule:${game.dealerRule}`, `headband:${game.headband}`];
    const rules = RULES[lang()];
    const sections = rules.map((section) => el("section", { id: `rules-${section.id}` }, el("h3", {}, section.title),
      ...section.blocks.map((block) => {
        if (block.type === "p") return el("p", {}, ...rich(block.text ?? ""));
        if (block.type === "h3") return el("h4", { id: `rules-${block.id}` }, block.text ?? "");
        return el(block.type, {}, ...(block.items ?? []).map((item) => {
          const chosen = item.option !== undefined && active.includes(item.option);
          const entry = el("li", chosen ? { class: "active" } : {}, ...rich(item.text));
          if (chosen) entry.append(el("span", { class: "badge" }, tr("active")));
          if (item.sub) entry.append(el("ul", {}, ...item.sub.map((sub) => el("li", {}, ...rich(sub.text)))));
          return entry;
        }));
      })));
    const contents = el("nav", { "aria-label": tr("contents") }, ...rules.map((section) =>
      button(section.title, "link", () => dialog.querySelector(`#rules-${section.id}`)?.scrollIntoView())));
    const summary = el("aside", { class: "summary" }, el("h3", {}, tr("activeTitle")), el("ul", {},
      el("li", {}, `${tr("rounds")}: ${game.rounds}`),
      el("li", {}, `${tr("wizardLead")}: ${tr(game.wizardLead)}`),
      el("li", {}, `${tr("dealerRule")}: ${tr(game.dealerRule ? "on" : "off")}`),
      el("li", {}, `${tr("headband")}: ${tr(game.headband ? "on" : "off")}`)),
      el("p", { class: "note" }, tr("activeNote")));
    const dialog = modal("helpDialog", tr("rules"), [summary, contents, el("div", { lang: lang() }, ...sections)]);
    // Safari needs the dialog laid out before it can scroll in it.
    // The focus goes to the rule as well: Safari may otherwise scroll back to the focused close button.
    if (jumpTo) requestAnimationFrame(() => {
      const rule = /** @type {HTMLElement | null} */ (dialog.querySelector(`#rules-${jumpTo}`));
      rule?.setAttribute("tabindex", "-1");
      rule?.focus({ preventScroll: true });
      rule?.scrollIntoView();
    });
  }

  return {
    bid, trump, roundEnd, gameOver, history, scoreTable, confirmNewGame, resume, help, closeGame, settings: settingsDialog,
    refresh: () => redraw?.(),
    /** A modal dialog is open, so the bots wait. */
    get paused() {
      return modals.size > 0;
    },
  };
}
