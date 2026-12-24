/**
 * Shows how a card gets to its row. The table still shows the state before the card was placed; pictures fly
 * over it, and afterwards the controller draws the new state. So nothing is lost if an animation is cut short.
 */
/** @import { Card, Pace, PlaceEvent, Step } from "./types" */
import { HUMAN, ROW_SIZE } from "./config.js";
import { stepsOf } from "./steps.js";
import { el } from "./view.js";

const EASE = "cubic-bezier(.45, .05, .25, 1)";
/** Between two cards of a row that leave one after the other, as a share of the step. */
const STAGGER = 0.09;

/**
 * @param {(card: Card) => HTMLElement} pictureOf a new picture of a card as it lies in a row
 * @param {() => Promise<void>} idle ends when no dialog is open: the game waits behind settings and scores
 */
export function createAnimator(pictureOf, idle) {
  const layer = el("div", { id: "flights", "aria-hidden": "true" });
  document.body.append(layer);
  /** Waiting steps; each entry ends its wait at once. @type {Set<() => void>} */
  const waits = new Set();
  /** "turn": skip all until `resume`; "event": only the card that is on its way (the screen has changed). @type {"turn" | "event" | null} */
  let cut = null;
  /** A card is on its way. */
  let placing = false;

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** @param {number} ms @returns {Promise<void>} */
  async function wait(ms) {
    await pause(ms);
    await idle();
  }

  /** @param {number} ms @returns {Promise<void>} */
  function pause(ms) {
    // Also without a pause the browser gets a chance to draw and to react to taps.
    const time = cut ? 0 : ms;
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        waits.delete(done);
        resolve();
      };
      const timer = setTimeout(done, time);
      waits.add(done);
    });
  }

  /** @param {"turn" | "event"} kind */
  function stop(kind) {
    if (cut !== "turn") cut = kind;
    layer.replaceChildren();
    for (const done of [...waits]) done();
  }

  /** @param {string} selector */
  const find = (selector) => /** @type {HTMLElement | null} */ (document.querySelector(selector));

  /**
   * Lets a picture of a card move from one box to another. It stays there until the table is drawn again.
   * @param {Card} card @param {DOMRect} from @param {{ left: number, top: number, width: number }} to
   * @param {number} ms @param {{ delay?: number, fade?: boolean }} [options]
   */
  function fly(card, from, to, ms, { delay = 0, fade = false } = {}) {
    if (cut) return;
    const flight = el("div", { class: "flight", "data-card": String(card) }, pictureOf(card));
    Object.assign(flight.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
    layer.append(flight);
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;
    /** @type {Keyframe[]} */
    const frames = calm()
      ? [{ opacity: fade ? 1 : 0, ...(fade ? { transform: start } : {}) }, { opacity: fade ? 0 : 1, ...(fade ? { transform: start } : {}) }]
      : [{ transform: start, opacity: 1 }, { transform: "none", opacity: fade ? 0 : 1 }];
    // A card that is taken stays visible for most of its way.
    if (fade && !calm()) frames.splice(1, 0, { opacity: 1, offset: 0.7 });
    flight.animate(frames, { duration: ms, delay, easing: EASE, fill: "both" });
  }

  /** "+8" at the player who takes a row. @param {HTMLElement} home @param {number} stings @param {number} ms */
  function gain(home, stings, ms) {
    if (cut) return;
    const box = home.getBoundingClientRect();
    const sign = el("div", { class: "gain" }, `+${stings}`);
    Object.assign(sign.style, { left: `${box.left + box.width / 2}px`, top: `${box.top + box.height / 2}px` });
    layer.append(sign);
    sign.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1.15, offset: 0.5 }, { opacity: 1, scale: 1 }], { duration: ms, fill: "both" });
  }

  return {
    /** Ends all motion of the running turn at once. */
    skip: () => stop("turn"),
    /** Ends the motion of the current card, e.g. because the device was turned. */
    settle: () => {
      if (placing) stop("event");
    },
    /** Motion is shown again. */
    resume: () => {
      cut = null;
    },
    wait,

    /** The cards of the bots turn over; `draw` shows the faces. @param {() => void} draw @param {number} ms */
    async reveal(draw, ms) {
      const turn = (/** @type {Keyframe[]} */ frames) => {
        if (cut || calm() || !ms) return;
        for (const card of document.querySelectorAll("#bots .card")) card.animate(frames, { duration: ms / 2, fill: "both", easing: "ease-in-out" });
      };
      turn([{ transform: "none" }, { transform: "scaleX(0)" }]);
      await wait(ms / 2);
      draw();
      turn([{ transform: "scaleX(0)" }, { transform: "none" }]);
      await wait(ms / 2);
    },

    /**
     * @param {PlaceEvent} event @param {Pace} pace
     * @param {(type: Step["type"]) => void} onStep called at the start of every step
     */
    async place(event, pace, onStep) {
      if (!pace.fly) return wait(0);
      placing = true;
      const { player, card, row, kind, taken, stings } = event;
      const line = find(`.row[data-row="${row}"]`);
      const source = find(player === HUMAN ? "#hand .own" : `.seat[data-player="${player}"] .card`);
      const home = find(player === HUMAN ? "#me" : `.seat[data-player="${player}"]`);
      const slots = /** @type {HTMLElement[]} */ (line ? [...line.children] : []);
      /** How many cards lie in the row. */
      const length = line ? line.querySelectorAll(".card").length : 0;

      for (const { type, ms } of stepsOf(event, pace)) {
        if (cut || !line || !source || !home) break;
        onStep(type);
        if (type === "mark") {
          for (const old of document.querySelectorAll(".row .fresh")) old.classList.remove("fresh");
          source.classList.add("moving");
          line.classList.add(kind === "add" ? "target" : "danger");
          if (kind === "add") slots[length].classList.add("goal");
        } else if (type === "fly") {
          const from = source.getBoundingClientRect();
          const goal = slots[kind === "add" ? length : kind === "low" ? 0 : ROW_SIZE - 1].getBoundingClientRect();
          let left = goal.left;
          if (kind === "full") {
            // The sixth card finds no place: it stops beside the fifth, above the counter, inside the screen.
            left = Math.min(goal.right + 4, innerWidth - goal.width - 4);
          }
          source.classList.add("gone");
          fly(card, from, { left, top: goal.top, width: goal.width }, ms);
        } else if (type === "alarm") {
          line.classList.add("alarm");
        } else if (type === "collect") {
          const box = home.getBoundingClientRect();
          const each = ms / (1 + STAGGER * (taken.length - 1));
          taken.forEach((lost, i) => {
            const from = slots[i].getBoundingClientRect();
            const width = Math.min(from.width * 0.5, box.height);
            slots[i].classList.add("gone");
            fly(lost, from, { left: box.left + (box.width - width) / 2, top: box.top + (box.height - width * 1.16) / 2, width }, each,
              { delay: i * STAGGER * each, fade: true });
          });
          gain(home, stings, ms);
        } else if (type === "settle") {
          const flight = find(`#flights .flight[data-card="${card}"]`);
          if (flight) {
            const from = flight.getBoundingClientRect();
            flight.remove();
            fly(card, from, slots[0].getBoundingClientRect(), ms);
          }
        }
        await wait(ms);
      }
    },

    /** The table has been drawn again: flying pictures are not needed any more. */
    clear() {
      layer.replaceChildren();
      placing = false;
      if (cut === "event") cut = null;
    },
  };
}
