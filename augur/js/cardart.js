/** Draws the cards as SVG text (PRD 5.4). No DOM, so the tests can check every card. */
/** @import { CardId, Suit, Theme } from "./types" */
import { isJester, isWizard, rankOf, suitOf } from "./cards.js";
import { SUITS } from "./config.js";
import { FACES, INDEX, PIPS } from "./cardart-data.js";

const BLACK = "#161616";
const RED = "#d00c22";
/** A classic deck in two colours. @type {Readonly<Record<Suit, string>>} */
export const SUIT_COLORS = Object.freeze({ spades: BLACK, hearts: RED, diamonds: RED, clubs: BLACK });
/** The blue of the court cards: RevK's #44F looked lilac, the user chose this darker one. */
const COURT_BLUE = "#17377a";
const GOLD = "#ffcc44"; // the gold of RevK's court cards

/** Index letters as strokes in a box of -500…500, like RevK's own. */
const LETTERS = {
  B: "M-190 -460L-190 460M-190 -460L40 -460C160 -460 210 -370 210 -250C210 -110 140 -30 40 -30L-190 -30M40 -30C170 -30 230 75 230 215C230 365 160 460 40 460L-190 460",
  D: "M-190 -460L-20 -460C150 -460 240 -280 240 0C240 280 150 460 -20 460L-190 460Z",
  Z: "M-210 -460L210 -460L-210 460L210 460",
  N: "M-200 460L-200 -460L200 460L200 -460",
  W: "M-330 -460L-170 460L0 -180L170 460L330 -460",
};
/** Letters that differ from the English ones. */
const GERMAN = /** @type {Record<number, string>} */ ({ 11: LETTERS.B, 12: LETTERS.D });

/** @param {string} d @param {string} color */
const letter = (d, color) =>
  `<path d="${d}" stroke="${color}" stroke-width="80" stroke-linecap="square" stroke-miterlimit="1.5" fill="none"/>`;

/** @param {Suit} suit @param {number} x @param {number} y @param {number} size */
const pip = (suit, x, y, size) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="-600 -600 1200 1200"><path d="${PIPS[suit]}" fill="${SUIT_COLORS[suit]}"/></svg>`;

/** @param {string} body @param {string} [label] */
const frame = (body, label = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-120 -168 240 336" width="240" height="336"${label}>`
  + `<rect x="-119.5" y="-167.5" width="239" height="335" rx="12" ry="12" fill="#fff" stroke="#000"/>${body}</svg>`;

/** Own drawings in the manner of the court cards: black outlines, gold trimmings. */
const DRAWN = {
  /** @param {string} color */
  wizard: (color) =>
    `<ellipse cx="0" cy="28" rx="47" ry="11" fill="${color}"/>`
    + `<path d="M-30 27C-14 14-8-20 2-37C10-50 30-48 38-34C28-38 17-34 15-22C15-4 22 14 31 27C12 36-12 36-30 27Z" fill="${color}"/>`
    + `<path d="M-24 18C-6 25 8 25 25 17L31 27C12 36-12 36-30 27Z" fill="${GOLD}"/>`
    + `<path d="M0-18l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1zM-7 1l2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="${GOLD}" stroke-width="1"/>`,
  /** @param {string} color */
  jester: (color) =>
    `<path d="M-26 20C-30 2-38-10-46-2C-46-30-18-28-4 4Z" fill="${color}"/>`
    + `<path d="M26 20C30 2 38-10 46-2C46-30 18-28 4 4Z" fill="${color}"/>`
    + `<path d="M-15 12C-12-14-6-30 0-40C6-30 12-14 15 12Z" fill="${GOLD}"/>`
    + `<path d="M-28 19Q0 4 28 19L30 34Q0 21-30 34Z" fill="${color}"/>`
    + `<path d="M-19 19l5 6-5 6-5-6zM0 14l5 6-5 6-5-6zM19 19l5 6-5 6-5-6z" fill="${GOLD}" stroke-width="1"/>`
    + `<g fill="${GOLD}"><circle cx="-46" cy="1" r="6"/><circle cx="0" cy="-44" r="6"/><circle cx="46" cy="1" r="6"/></g>`,
};

/** @param {"wizard" | "jester"} kind @param {Suit} suit @param {string} lang */
function special(kind, suit, lang) {
  const color = SUIT_COLORS[suit];
  // Z/N in German, W/J in English; the J is the jack's from RevK.
  const stroke = kind === "wizard" ? (lang === "de" ? LETTERS.Z : LETTERS.W) : (lang === "de" ? LETTERS.N : INDEX[11]);
  const sign = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size) =>
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="-500 -500 1000 1000">${letter(stroke, color)}</svg>`;
  const corner = `${sign(-114.4, -156, 32)}${pip(suit, -111.8, -119, 26.8)}`;
  const hat = `<g transform="translate(0 -4) scale(1.5)" stroke="#111" stroke-width="1.6" stroke-linejoin="round">${DRAWN[kind](color)}</g>`;
  return `<rect x="-82.4" y="-130.4" width="164.8" height="260.8" fill="none" stroke="${GOLD}" stroke-width="3"/>`
    + `${hat}${sign(-23, 76, 46)}${corner}<g transform="rotate(180)">${corner}</g>`;
}

/**
 * @param {CardId} card
 * @param {{ lang?: "de" | "en" }} [options]
 * @returns {string} a complete SVG document of 240 × 336 units
 */
export function cardSvg(card, { lang = "de" } = {}) {
  if (isWizard(card)) return frame(special("wizard", SUITS[(card - 52) % 4], lang));
  if (isJester(card)) return frame(special("jester", SUITS[card % 4], lang));
  const suit = /** @type {Suit} */ (suitOf(card));
  const rank = /** @type {number} */ (rankOf(card));
  const code = "23456789TJQKA"[rank - 2] + suit[0].toUpperCase();
  // Ids carry the language, so that both versions of a card can share a page.
  const body = FACES[/** @type {keyof typeof FACES} */ (code)]
    .replaceAll("{ID}", `${lang}-`)
    .replaceAll("{PIP}", PIPS[suit])
    .replaceAll("{INDEX}", (lang === "de" && GERMAN[rank]) || INDEX[rank])
    .replaceAll("{SUIT}", SUIT_COLORS[suit])
    .replace(/#44F\b/g, COURT_BLUE);
  return frame(body);
}

/** Card backs: an augur's eye over a lattice, in the colours of the theme. */
const BACKS = /** @type {Record<Theme, { ground: string, line: string }>} */ ({
  navy: { ground: "#14284b", line: "#d9b45a" },
  darkgreen: { ground: "#123d2a", line: "#d9b45a" },
});

/** @param {Theme} [theme] */
export function backSvg(theme = "navy") {
  const { ground, line } = BACKS[theme];
  const rays = Array.from({ length: 16 }, (_, i) =>
    `<path d="M0-58L0-${i % 2 ? 70 : 82}" transform="rotate(${i * 22.5})"/>`).join("");
  return frame(
    `<defs><pattern id="lattice-${theme}" width="18" height="18" patternUnits="userSpaceOnUse">`
    + `<path d="M9 0L18 9L9 18L0 9Z" fill="none" stroke="${line}" stroke-opacity=".35"/></pattern></defs>`
    + `<rect x="-108" y="-156" width="216" height="312" rx="8" fill="${ground}"/>`
    + `<rect x="-108" y="-156" width="216" height="312" rx="8" fill="url(#lattice-${theme})"/>`
    + `<rect x="-98" y="-146" width="196" height="292" rx="5" fill="none" stroke="${line}" stroke-width="2"/>`
    + `<g stroke="${line}" stroke-width="3" stroke-linecap="round" fill="none"><circle r="52" fill="${ground}"/>${rays}`
    + `<path d="M-38 0Q0-34 38 0Q0 34-38 0Z"/><circle r="13" fill="${line}"/></g>`);
}
