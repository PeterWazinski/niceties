/** Draws the cards as SVG text (PRD 5.5). No DOM, so the tests can check every card. */
/** @import { Card } from "./types" */
import { stingsOf } from "./cards.js";
import { INK, waspSvg, YELLOW } from "./wasp.js";

/** hand: 100 × 140; row: the flatter card on the table, 100 × 116 */
/** @typedef {"hand" | "row"} CardForm */

const HEIGHT = Object.freeze({ hand: 140, row: 116 });

/**
 * Digits as strokes in a box of -500…500 with their extent to the left and right. The lines follow
 * the index digits of RevK's playing cards (CC0), which Augur uses too; the 1 is an own one.
 * @type {readonly (readonly [path: string, left: number, right: number])[]}
 */
const DIGITS = [
  ["M-175 0L-175 -285A175 175 0 0 1 175 -285L175 285A175 175 0 0 1 -175 285Z", 175, 175],
  ["M-150 -330L40 -460L40 460", 150, 40],
  ["M-225 -225C-245 -265 -200 -460 0 -460C200 -460 225 -325 225 -225C225 -25 -225 160 -225 460L225 460", 225, 225],
  ["M-250 -460L200 -460L-110 -80C-100 -90 -50 -120 0 -120C200 -120 250 0 250 150C250 350 170 460 -30 460C-230 460 -260 300 -260 300", 260, 250],
  ["M150 460L150 -460L-300 175L-300 200L270 200", 300, 270],
  ["M170 -460L-175 -460L-210 -115C-210 -115 -200 -200 0 -200C100 -200 255 -80 255 120C255 320 180 460 -20 460C-220 460 -255 285 -255 285", 255, 255],
  ["M-250 100A250 250 0 0 1 250 100L250 210A250 250 0 0 1 -250 210L-250 -210A250 250 0 0 1 0 -460C150 -460 180 -400 200 -375", 250, 250],
  ["M-265 -460L265 -460C135 -200 -90 100 -90 460", 265, 265],
  ["M-1 -50A205 205 0 1 1 1 -50L-1 -50A255 255 0 1 0 1 -50Z", 255, 255],
  ["M250 -100A250 250 0 0 1 -250 -100L-250 -210A250 250 0 0 1 250 -210L250 210A250 250 0 0 1 0 460C-150 460 -180 400 -200 375", 250, 250],
];
const STROKE = 112;
const GAP = 200;

/** The width of a number in digit units. @param {string} digits */
const widthOf = (digits) =>
  [...digits].reduce((sum, digit) => sum + DIGITS[Number(digit)][1] + DIGITS[Number(digit)][2] + GAP, STROKE - GAP);

/**
 * @param {number} number @param {number} height
 * @param {{ left?: number, center?: number, middle: number }} place left edge or center, and the middle of the height
 */
function numberSvg(number, height, { left, center, middle }) {
  const digits = String(number);
  const scale = height / (920 + STROKE);
  let x = STROKE / 2;
  const paths = [...digits].map((digit) => {
    const [d, before, after] = DIGITS[Number(digit)];
    x += before;
    const path = `<path d="${d}" transform="translate(${x} 0)"/>`;
    x += after + GAP;
    return path;
  });
  const start = left ?? (center ?? 0) - (widthOf(digits) * scale) / 2;
  return `<g class="number" transform="translate(${start.toFixed(2)} ${middle}) scale(${scale.toFixed(5)})" fill="none" stroke="${INK}"`
    + ` stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">${paths.join("")}</g>`;
}

/** Where the wasps sit, around the middle of the free part of the card. @type {Record<number, [number, number][]>} */
const PLACES = {
  1: [[0, 0]],
  2: [[-23, 0], [23, 0]],
  3: [[0, -14], [-26, 11], [26, 11]],
  5: [[-29, -14], [29, -14], [0, 0], [-29, 15], [29, 15]],
  7: [[-18, -19], [18, -19], [-32, 0], [0, 0], [32, 0], [-18, 19], [18, 19]],
};
const TILT = [-10, 10, 6, -8, 9, -6, 8];
/** @type {Record<CardForm, { number: number, middle: number, stretch: number, size: Record<number, number> }>} */
const FORMS = {
  hand: { number: 42, middle: 95, stretch: 1.4, size: { 1: 0.76, 2: 0.48, 3: 0.44, 5: 0.36, 7: 0.29 } },
  row: { number: 38, middle: 82, stretch: 1, size: { 1: 0.58, 2: 0.46, 3: 0.36, 5: 0.31, 7: 0.25 } },
};
/** The more wasps, the warmer the card. The color only repeats what the wasps say. @type {Record<number, string>} */
export const GROUND = Object.freeze({ 1: "#ffffff", 2: "#fff6d2", 3: "#ffeba3", 5: "#ffd0a0", 7: "#ff9e80" });

/** @param {CardForm} form @param {string} ground @param {string} body */
const frame = (form, ground, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${HEIGHT[form]}" width="100" height="${HEIGHT[form]}">`
  + `<rect x="1" y="1" width="98" height="${HEIGHT[form] - 2}" rx="9" fill="${ground}" stroke="${INK}" stroke-width="1.6"/>${body}</svg>`;

/** @param {Card} card @param {CardForm} [form] a complete SVG document */
export function cardSvg(card, form = "hand") {
  const stings = stingsOf(card);
  const { number, middle, stretch, size } = FORMS[form];
  const wasps = PLACES[stings].map(([x, y], i) =>
    waspSvg(`translate(${50 + x} ${(middle + y * stretch).toFixed(1)}) rotate(${stings === 1 ? 0 : TILT[i]}) scale(${size[stings]})`));
  return frame(form, GROUND[stings], numberSvg(card, number, { left: 8, middle: 8 + number / 2 }) + wasps.join(""));
}

/** The back of a card in play: honeycombs. */
export const backSvg = () => frame("row", "#ffe08a",
  `<path d="M50 34L70 45.5V68.5L50 80L30 68.5V45.5ZM50 34V12M70 45.5L89 34.5M70 68.5L89 79.5M50 80V104M30 68.5L11 79.5M30 45.5L11 34.5"`
  + ` fill="none" stroke="#c98500" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);

/** The sting counter at a row: a small comb without a frame, yellow when the row is full. @param {number} stings @param {boolean} full */
export const combSvg = (stings, full) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 116" width="100" height="116">`
  + `<path d="M50 5L96 31V85L50 111L4 85V31Z" fill="${full ? YELLOW : "#ffffff"}"/>`
  + `${numberSvg(stings, stings > 9 ? 46 : 52, { center: 50, middle: 58 })}</svg>`;
