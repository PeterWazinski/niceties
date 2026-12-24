/** What the table shows when a card is placed, as a list of steps with their times (PRD 5.2, 5.3). No DOM. */
/** @import { Pace, PlaceEvent, Step } from "./types" */

/**
 * - mark: the card and the row it belongs to are marked
 * - fly: the card flies to its place; the sixth card of a row flies beside the fifth
 * - alarm: the row was full
 * - collect: the cards of the row fly to the player
 * - settle: the sixth card moves to the start of the row
 * - rest: the result can be looked at
 * @type {Readonly<Record<PlaceEvent["kind"], readonly Step["type"][]>>}
 */
const STEPS = Object.freeze({
  add: ["mark", "fly", "rest"],
  full: ["mark", "fly", "alarm", "collect", "settle", "rest"],
  low: ["mark", "collect", "fly", "rest"],
});

/** @param {PlaceEvent} event @param {Pace} pace @returns {Step[]} */
export const stepsOf = (event, pace) => STEPS[event.kind].map((type) => ({ type, ms: pace[type] }));
