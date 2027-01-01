/** Draws the table from the game state (PRD 5.1). No rules and no decisions here. */
/** @import { CardId, GameState, Language, PlayerId, Theme } from "./types" */
import { backSvg, cardSvg, SUIT_COLORS } from "./cardart.js";
import { PIPS } from "./cardart-data.js";
import { isJester, isWizard, rankOf, suitOf } from "./cards.js";
import { HUMAN, PLAYERS, SUITS } from "./config.js";
import { headbandBidding, legalCards, leadSuit } from "./rules.js";
import { seatLevel } from "./bots/profiles.js";

/** @typedef {ReturnType<typeof import("./i18n.js").translator>} Translate */

export const SUIT_SIGNS = Object.freeze({ spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" });

/** @param {string} tag @param {Record<string, string>} [attributes] @param {(Node | string)[]} children */
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

const pictures = new Map();
/** @param {CardId} card @param {Language} lang */
function picture(card, lang) {
  const key = `${lang}${card}`;
  if (!pictures.has(key)) pictures.set(key, "data:image/svg+xml," + encodeURIComponent(cardSvg(card, { lang })));
  return el("img", { src: pictures.get(key), alt: "", draggable: "false" });
}

/** The back of a card, in the colours of the theme. @param {Translate} t */
export function hiddenCard(t) {
  const theme = /** @type {Theme} */ (document.documentElement.dataset.theme ?? "navy");
  return el("span", { class: "card back", role: "img", "aria-label": t("hiddenCard") },
    el("img", { src: "data:image/svg+xml," + encodeURIComponent(backSvg(theme)), alt: "", draggable: "false" }));
}

/** @param {CardId} card @param {Translate} t */
export function cardName(card, t) {
  if (isWizard(card)) return t("wizard");
  if (isJester(card)) return t("jester");
  const rank = /** @type {number} */ (rankOf(card));
  const rankName = rank > 10 ? t(/** @type {"rank11"} */ (`rank${rank}`)) : String(rank);
  return t("suitCard", { suit: t(/** @type {"spades"} */ (suitOf(card))), rank: rankName });
}

/** @param {CardId} card @param {Language} lang @param {Translate} t */
export const cardElement = (card, lang, t) =>
  el("span", { class: "card", role: "img", "aria-label": cardName(card, t), "data-card": String(card) }, picture(card, lang));

/**
 * The corner of a card, large: rank or letter over the suit. The small layouts show it instead of the
 * picture of the trump card, on which the suits are hard to tell apart (PRD 5.1).
 * @param {CardId} card @param {Translate} t
 */
function cardIndex(card, t) {
  const rank = rankOf(card);
  const text = isWizard(card) ? t("indexWizard") : isJester(card) ? t("indexJester")
    : /** @type {number} */ (rank) > 10 ? t(/** @type {"index11"} */ (`index${rank}`)) : String(rank);
  // Wizards and jesters carry the suits in the same order as their pictures (cardart.js).
  const suit = isWizard(card) ? SUITS[(card - 52) % 4] : isJester(card) ? SUITS[card % 4]
    : /** @type {import("./types").Suit} */ (suitOf(card));
  const pip = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-600 -600 1200 1200"><path d="${PIPS[suit]}" fill="${SUIT_COLORS[suit]}"/></svg>`;
  const index = el("span", { class: "card-index", role: "img", "aria-label": cardName(card, t) },
    el("b", {}, text), el("img", { src: "data:image/svg+xml," + encodeURIComponent(pip), alt: "" }));
  index.style.color = SUIT_COLORS[suit];
  return index;
}

/** What a player still has to do, for the portrait layout: "2 to go", "exactly", "1 too many". @param {number} left @param {Translate} t */
function bubble(left, t) {
  const text = left > 0 ? t("bubbleLeft", { n: left }) : left === 0 ? t("bubbleExact") : t("bubbleOver", { n: -left });
  return el("div", { class: `bubble ${left < 0 ? "over" : left === 0 ? "exact" : ""}`.trim(), "aria-hidden": "true" }, text);
}

/** @param {PlayerId} player @param {Translate} t */
export const playerName = (player, t) => (player === HUMAN ? t("you") : t("bot", { n: player }));

/** @param {string} id */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {(card: CardId) => void} onCard called when a card of the own hand is tapped */
export function createView(onCard) {
  /** Keeps the card elements of the hand, so that focus survives a redraw. */
  let handKey = "";
  const slots = Array.from({ length: PLAYERS }, (_, player) => byId(`slot${player}`));

  byId("hand").addEventListener("click", (event) => {
    const button = /** @type {HTMLElement} */ (event.target).closest("button[data-card]");
    if (button) onCard(Number(button.getAttribute("data-card")));
  });

  /** @param {GameState} state @param {Translate} t @param {Language} lang */
  function hand(state, t, lang) {
    const cards = sortHand(state.hands[HUMAN]);
    const container = byId("hand");
    // Forehead round: the own card is not shown until all have bid.
    const hidden = headbandBidding(state);
    const key = `${lang}${hidden ? document.documentElement.dataset.theme : ""}${hidden}${cards.join()}`;
    if (key !== handKey) {
      handKey = key;
      // Rows of the portrait layouts (PRD 5.2): the iPad lays 6 cards and more in two rows (breaks .r2); the
      // iPhone does the same up to 10 cards and uses three rows from 11 cards on (breaks .r3, class "three").
      // CSS shows the breaks of the active layout; elsewhere all breaks are hidden.
      const n = cards.length;
      const rows = n >= 6 ? 2 : 1;
      const perRow = Math.ceil(n / rows);
      const three = n >= 11;
      const perRow3 = Math.ceil(n / 3);
      container.classList.toggle("three", three);
      container.style.setProperty("--rows", String(rows));
      container.style.setProperty("--per-row", String(Math.max(perRow, 1)));
      container.style.setProperty("--rows-phone", String(three ? 3 : rows));
      container.style.setProperty("--per-row-phone", String(Math.max(three ? perRow3 : perRow, 1)));
      container.style.setProperty("--count", String(Math.max(n, 1)));
      /** @type {(HTMLElement | SVGElement)[]} */
      const items = hidden ? cards.map(() => hiddenCard(t))
        : cards.map((card) => {
          // Phones show the large corner instead of the picture; the button already carries the name.
          const index = cardIndex(card, t);
          index.setAttribute("aria-hidden", "true");
          return el("button", { type: "button", class: "card", "data-card": String(card), "aria-label": cardName(card, t) },
            picture(card, lang), index);
        });
      const breaks = [
        ...(rows > 1 ? [[perRow, "r2"]] : []),
        ...(three ? [[perRow3, "r3"], [2 * perRow3, "r3"]] : []),
      ].sort((a, b) => Number(b[0]) - Number(a[0]));
      for (const [at, kind] of breaks) items.splice(Number(at), 0, el("span", { class: `row-break ${kind}`, "aria-hidden": "true" }));
      container.replaceChildren(...items);
    }
    if (hidden) return;
    const choosing = state.phase === "PLAY" && (state.leader + state.trick.length) % PLAYERS === HUMAN;
    const legal = choosing ? legalCards(state, HUMAN, state.settings) : [];
    for (const button of container.querySelectorAll("button.card")) {
      const playable = choosing && legal.includes(Number(button.getAttribute("data-card")));
      button.classList.toggle("playable", playable);
      button.classList.toggle("dim", choosing && !playable);
      button.setAttribute("aria-disabled", String(!playable));
    }
  }

  /** @param {GameState} state @param {Translate} t @param {Language} lang */
  function trick(state, t, lang) {
    // After the last trick of a round it stays visible behind the result.
    const over = state.phase === "ROUND_DONE" || state.phase === "GAME_OVER";
    const plays = over ? state.tricks.at(-1)?.plays ?? [] : state.trick;
    byId("trick").className = "trick";
    slots.forEach((slot, player) => {
      const card = plays.find((play) => play.player === player)?.card;
      const key = card === undefined ? "" : `${lang}${card}`;
      if (slot.dataset.key === key) return; // no second animation for a card that is already there
      slot.dataset.key = key;
      slot.replaceChildren(...(card === undefined ? [] : [cardElement(card, lang, t), cardIndex(card, t)]));
    });
  }

  /** @param {GameState} state @param {PlayerId} player @param {Translate} t @param {Language} lang */
  function seat(state, player, t, lang) {
    const bid = state.bids[player];
    const won = state.tricksWon[player];
    // Feathers (PRD 5.7): filled = won, green while the bid is met exactly, red beyond the bid.
    const hit = bid !== null && won === bid;
    const boxes = Array.from({ length: Math.max(state.round, won) }, (_, i) => {
      const beyond = bid !== null && i >= bid && i < won;
      const classes = ["box", i < won ? "taken" : "", beyond ? "beyond" : "", i < won && hit ? "hit" : ""];
      return el("span", { class: classes.filter(Boolean).join(" ") });
    });
    // Name and strength as separate parts, so that narrow layouts can put the strength on its own line.
    const strength = player === HUMAN ? []
      : [el("span", { class: "sep" }, " · "), el("span", { class: "level" }, t(seatLevel(state.settings.level, player)))];
    // Forehead round: the others' cards lie open at their seats until they are played.
    const open = state.settings.headband && state.round === 1 && player !== HUMAN ? state.hands[player] : [];
    const name = el("div", { class: "name" }, playerName(player, t), ...strength);
    if (state.dealer === player) name.append(el("span", { class: "dealer", title: t("dealer") }, t("dealer")));
    byId(`seat${player}`).replaceChildren(
      name,
      el("div", { class: "boxes", "aria-hidden": "true" }, ...boxes),
      ...(bid === null ? [] : [bubble(bid - won, t)]),
      el("div", { class: "count", "aria-label": bid === null ? t("wonNoBid") : t("won", { won, bid }) },
        `${won} / ${bid ?? t("none")}`),
      ...open.map((card) => el("div", { class: "seat-card" }, cardElement(card, lang, t), cardIndex(card, t))),
    );
  }

  /** @param {GameState} state @param {Translate} t @param {Language} lang */
  function info(state, t, lang) {
    byId("round").textContent = t("round", { n: state.round, of: state.settings.rounds });
    const trumpName = state.trump ? `${SUIT_SIGNS[state.trump]} ${t(state.trump)}` : t("noTrump");
    const trumpCard = state.trumpCard === null ? [] : [cardElement(state.trumpCard, lang, t), cardIndex(state.trumpCard, t)];
    byId("trump").replaceChildren(...trumpCard, el("div", { class: "suit-name" }, state.phase === "CHOOSE_TRUMP" ? t("none") : trumpName));
    const led = leadSuit(state.trick, state.settings);
    byId("led").textContent = led ? `${SUIT_SIGNS[led]} ${t(led)}` : t("none");
  }

  /** One line for the portrait layout: "Du 120 · B1 80 · B2 95 · B3 60"; a tap opens the whole table. @param {GameState} state @param {Translate} t */
  function scoreLine(state, t) {
    const names = [t("you"), ...[1, 2, 3].map((n) => t("botShort", { n }))];
    byId("scoreLine").replaceChildren(el("span", { class: "label" }, `${t("scoreTitle")} ▾`),
      el("span", { class: "line" }, state.totals.map((total, p) => `${names[p]} ${total}`).join(" · ")));
  }

  /** @param {GameState} state @param {Translate} t */
  function scores(state, t) {
    const head = el("tr", {}, el("th", {}, "#"), ...[0, 1, 2, 3].map((p) => el("th", {}, playerName(p, t))));
    const running = [0, 0, 0, 0];
    const rows = Array.from({ length: state.settings.rounds }, (_, i) => {
      const result = state.history[i];
      const cells = [0, 1, 2, 3].map((p) => {
        if (result) running[p] += result.points[p];
        return el("td", {}, result ? String(running[p]) : "");
      });
      const current = i + 1 === state.round && state.phase !== "GAME_OVER";
      return el("tr", current ? { class: "now" } : {}, el("td", {}, String(i + 1)), ...cells);
    });
    const foot = el("tr", {}, el("td", {}, "Σ"), ...state.totals.map((total) => el("td", {}, String(total))));
    byId("score").replaceChildren(el("thead", {}, head), el("tbody", {}, ...rows), el("tfoot", {}, foot));
  }

  return {
    /** @param {GameState} state @param {{ t: Translate, lang: Language, status: string, turn: PlayerId | null }} options */
    render(state, { t, lang, status, turn }) {
      info(state, t, lang);
      byId("status").textContent = status;
      for (let player = 0; player < PLAYERS; player++) {
        seat(state, player, t, lang);
        byId(`seat${player}`).classList.toggle("turn", turn === player);
      }
      trick(state, t, lang);
      hand(state, t, lang);
      scores(state, t);
      scoreLine(state, t);
    },
    /** Lets the finished trick move to its winner. @param {PlayerId} winner */
    sweep: (winner) => byId("trick").classList.add(`to${winner}`),
    /** @param {Theme} theme */
    setTheme(theme) {
      document.documentElement.dataset.theme = theme;
    },
  };
}

/** Left to right in the hand: clubs, spades, hearts, diamonds (indices of SUITS: spades, hearts, diamonds, clubs). */
const SUIT_PLACE = [1, 2, 3, 0];

/** Wizards first, then by suit from high to low, jesters last. @param {readonly CardId[]} cards */
export function sortHand(cards) {
  const key = (/** @type {CardId} */ card) =>
    (isWizard(card) ? -1 : isJester(card) ? 99 : SUIT_PLACE[Math.floor(card / 13)] * 20 + 14 - card % 13);
  return [...cards].sort((a, b) => key(a) - key(b));
}
