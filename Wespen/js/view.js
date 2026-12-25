/** Draws the table from the game state (PRD 5.1). No rules and no decisions here. */
/** @import { Card, GameState } from "./types" */
/** @import { Translate } from "./i18n.js" */
import { sumStings } from "./cards.js";
import { backSvg, cardSvg, combSvg } from "./cardart.js";
import { HAND_SIZE, HUMAN, ROW_SIZE, TARGET } from "./config.js";
import { cardName, playerName } from "./i18n.js";
import { isFull } from "./rules.js";
import { ranking } from "./scoring.js";

/** @param {string} tag @param {Record<string, string>} [attributes] @param {(Node | string)[]} children */
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

/** @param {string} id */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * Pictures are made once per place and card and then moved, never drawn again: no flicker, and the
 * focus survives a redraw.
 */
function createPictures() {
  /** @type {Map<string, HTMLElement>} */
  const made = new Map();
  /** @param {string} key @param {() => string} svg */
  return (key, svg) => {
    let image = made.get(key);
    if (!image) {
      image = el("img", { src: "data:image/svg+xml," + encodeURIComponent(svg()), alt: "", draggable: "false", decoding: "sync" });
      made.set(key, image);
    }
    return image;
  };
}

/**
 * @param {{ onCard: (card: Card) => void, onRow: (row: number) => void }} handlers called for taps on
 *   the own hand and on a row; the controller decides whether they count
 */
export function createView({ onCard, onRow }) {
  const picture = createPictures();
  /** The last answer came from the keyboard: then the next question takes the focus. */
  let byKeyboard = false;
  /** @type {Map<Card, HTMLElement>} */
  const buttons = new Map();
  const rowsHost = /** @type {HTMLElement} */ (byId("rows").firstElementChild);
  const handHost = /** @type {HTMLElement} */ (byId("hand").firstElementChild);

  handHost.addEventListener("click", (event) => {
    const button = /** @type {HTMLElement} */ (event.target).closest("button");
    if (!button) return;
    byKeyboard = event.detail === 0;
    onCard(Number(button.dataset.card));
  });
  rowsHost.addEventListener("click", (event) => {
    const button = /** @type {HTMLElement} */ (event.target).closest("button");
    if (!button) return;
    byKeyboard = event.detail === 0;
    onRow(Number(button.dataset.row));
  });

  /** The place in the order in which the cards of this turn are placed. @param {GameState} state @param {Card} card */
  const orderOf = (state, card) => state.played.findIndex((play) => play.card === card) + 1;

  /** @param {number} order */
  const badge = (order) => el("span", { class: "order", "aria-hidden": "true" }, String(order));

  /** The card of the own hand that is on its way to a row. @param {GameState} state */
  const ownPlayed = (state) => state.queue.find((play) => play.player === HUMAN)?.card;

  /** @param {GameState} state @param {Translate} t @param {boolean} choosing */
  function rows(state, t, choosing) {
    const event = state.event;
    rowsHost.replaceChildren(el("span", { class: "head", "aria-hidden": "true" }, t("stings")), ...state.rows.flatMap((cards, i) => {
      const stings = sumStings(cards);
      const full = isFull(cards);
      const slots = Array.from({ length: ROW_SIZE }, (_, k) => {
        const card = cards[k];
        if (card === undefined) return el("span", { class: "slot" });
        const fresh = event?.card === card ? " fresh" : "";
        /** @type {Record<string, string>} */
        const label = choosing ? {} : { role: "img", "aria-label": cardName(card, t) };
        return el("span", { class: `card${fresh}`, "data-card": String(card), ...label }, picture(`row${card}`, () => cardSvg(card, "row")));
      });
      const name = `row${full ? " full" : ""}${choosing ? " choice" : ""}`;
      const row = choosing
        ? el("button", { type: "button", class: name, "data-row": String(i), "aria-label": t("takeRow", { row: i + 1, n: stings }) }, ...slots)
        : el("div", { class: name, "data-row": String(i), role: "group", "aria-label": t("row", { row: i + 1 }) }, ...slots);
      const comb = el("span", { class: "comb", role: "img", "data-stings": String(stings), "aria-label": t("rowStings", { n: stings, row: i + 1 }) },
        picture(`comb${i}/${stings}/${full}`, () => combSvg(stings, full)));
      return [row, comb];
    }));
  }

  /** @param {GameState} state @param {Translate} t @param {boolean} active */
  function hand(state, t, active) {
    const own = ownPlayed(state);
    const cards = [...state.hands[HUMAN], ...(own === undefined ? [] : [own])].sort((a, b) => a - b);
    const elements = cards.map((card) => {
      let button = buttons.get(card);
      if (!button) {
        button = el("button", { type: "button", class: "card", "data-card": String(card) }, picture(`hand${card}`, () => cardSvg(card)));
        buttons.set(card, button);
      }
      button.setAttribute("aria-label", card === own ? t("inOrder", { card: cardName(card, t), n: orderOf(state, card) }) : cardName(card, t));
      button.querySelector(".order")?.remove();
      if (card === own) button.append(badge(orderOf(state, card)));
      button.setAttribute("aria-disabled", String(!active));
      button.className = `card${active ? "" : card === own ? " own" : " dim"}`;
      return button;
    });
    // Only touch the page if the cards changed: moving a button would take its focus away.
    if (elements.length !== handHost.children.length || elements.some((element, i) => handHost.children[i] !== element)) {
      handHost.replaceChildren(...elements);
    }
  }

  /** What lies in front of a bot: its hidden card, or the card of this turn. @param {GameState} state @param {number} player @param {Translate} t */
  function cardOf(state, player, t) {
    if (state.chosen[player] !== null) return el("span", { class: "card", role: "img", "aria-label": t("hiddenCard") }, picture(`back${player}`, backSvg));
    const card = state.played.find((play) => play.player === player)?.card;
    if (card === undefined) return el("span", { class: "slot" });
    const waiting = state.queue.some((play) => play.player === player);
    const next = state.queue[0]?.player === player ? " next" : "";
    const label = waiting ? t("inOrder", { card: cardName(card, t), n: orderOf(state, card) }) : cardName(card, t);
    return el("span", { class: `card${waiting ? next : " placed"}`, role: "img", "aria-label": label },
      picture(`seat${player}/${card}`, () => cardSvg(card, "row")), ...(waiting ? [badge(orderOf(state, card))] : []));
  }

  /** @param {GameState} state @param {Translate} t */
  function seats(state, t) {
    byId("bots").replaceChildren(...state.hands.slice(1).map((_, i) => {
      const player = i + 1;
      return el("div", { class: "seat", "data-player": String(player) },
        cardOf(state, player, t),
        el("div", { class: "facts" },
          el("b", {}, playerName(player, t)),
          el("span", {}, t("nest", { n: sumStings(state.nests[player]) })),
          el("span", { class: "total" }, t("total", { n: state.totals[player] }))));
    }));
    byId("me").replaceChildren(el("b", {}, playerName(HUMAN, t)),
      el("span", {}, t("nest", { n: sumStings(state.nests[HUMAN]) })), el("span", {}, t("total", { n: state.totals[HUMAN] })));
  }

  /** @param {GameState} state @param {Translate} t */
  function scores(state, t) {
    const rows = ranking(state.totals).map(({ player, total }) => el("tr", player === HUMAN ? { class: "me" } : {},
      el("th", { scope: "row" }, playerName(player, t)), el("td", {}, String(sumStings(state.nests[player]))), el("td", {}, String(total))));
    byId("scores").replaceChildren(el("h2", {}, t("scoreTitle")),
      el("table", {}, el("thead", {}, el("tr", {}, ...[t("name"), t("nestHead"), t("totalHead")].map((text) => el("th", { scope: "col" }, text)))),
        el("tbody", {}, ...rows)),
      el("p", {}, t("goal", { target: TARGET })));
  }

  return {
    /** A further picture of a card as it lies in a row, for the animation. @param {Card} card */
    pictureOf: (card) => /** @type {HTMLElement} */ (picture(`fly${card}`, () => cardSvg(card, "row")).cloneNode()),
    /**
     * @param {GameState} state
     * @param {{ t: Translate, status: string, ask: "card" | "row" | null }} options `ask`: what the human has to choose now
     */
    render(state, { t, status, ask }) {
      byId("roundText").textContent = t("round", { round: state.round });
      byId("turnText").textContent = t("turn", { turn: state.turn, of: HAND_SIZE });
      byId("status").textContent = status;
      seats(state, t);
      rows(state, t, ask === "row");
      hand(state, t, ask === "card");
      scores(state, t);
      byId("app").dataset.ask = ask ?? "";
      // The card that had the focus is gone or was played: go on with the first possible answer.
      const host = ask === "row" ? rowsHost : handHost;
      if (ask && byKeyboard && !host.contains(document.activeElement)) host.querySelector("button")?.focus();
    },
    /** The human has answered: show at once which card was tapped, before anything else moves. @param {"card" | "row"} kind @param {number} value */
    answered(kind, value) {
      byId("app").dataset.ask = "";
      if (kind === "row") return;
      for (const [card, button] of buttons) {
        button.setAttribute("aria-disabled", "true");
        button.className = `card ${card === value ? "own" : "dim"}`;
      }
    },
    /** @param {boolean} on */
    setCounter(on) {
      byId("app").dataset.counter = on ? "on" : "off";
    },
    /** Changes the status line alone. @param {string} status */
    say(status) {
      byId("status").textContent = status;
    },
  };
}
