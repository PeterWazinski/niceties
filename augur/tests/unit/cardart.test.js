import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { backSvg, BUZZARD_HEAD, cardSvg, SUIT_COLORS } from "../../js/cardart.js";
import { cardId } from "../../js/cards.js";
import { INDEX } from "../../js/cardart-data.js";

/** Throws unless every element is closed in order and every attribute is quoted. */
function assertWellFormed(svg) {
  const open = [];
  const tag = /<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g;
  assert.equal(svg.replace(tag, "").trim(), "", "nothing but tags");
  for (const [, closing, name, , selfClosing] of svg.matchAll(tag)) {
    if (closing) assert.equal(open.pop(), name);
    else if (!selfClosing) open.push(name);
  }
  assert.deepEqual(open, []);
}

/** Every `#id` that is used is defined once. */
function assertReferences(svg) {
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of svg.matchAll(/(?:href="|url\()#([^")]+)/g)) assert.ok(ids.includes(id), id);
}

test("all 60 cards and the backs are complete SVG documents without outside references", () => {
  const pictures = [backSvg("navy"), backSvg("darkgreen")];
  for (const lang of /** @type {const} */ (["de", "en"])) {
    for (let id = 0; id < 60; id++) pictures.push(cardSvg(id, { lang }));
  }
  for (const svg of pictures) {
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.match(svg, /^<svg [^>]*viewBox="-120 -168 240 336"/);
    assertWellFormed(svg);
    assertReferences(svg);
    assert.doesNotMatch(svg, /\{[A-Z]+\}|undefined|NaN/);
    assert.doesNotMatch(svg, /href="(?!#)|url\((?!#)|@font-face|font-family|<text/);
  }
});

test("the corner letters match rank and language", () => {
  const corner = (id, lang) => cardSvg(id, { lang });
  const jack = cardId("hearts", 11);
  const queen = cardId("hearts", 12);
  const king = cardId("hearts", 13);
  assert.ok(corner(jack, "en").includes(INDEX[11]) && !corner(jack, "de").includes(INDEX[11]), "J becomes B");
  assert.ok(corner(queen, "en").includes(INDEX[12]) && !corner(queen, "de").includes(INDEX[12]), "Q becomes D");
  assert.ok(corner(king, "en").includes(INDEX[13]) && corner(king, "de").includes(INDEX[13]));
  for (let rank = 2; rank <= 10; rank++) assert.ok(corner(cardId("clubs", rank), "de").includes(INDEX[rank]));
  const strokes = (id, lang) => cardSvg(id, { lang }).match(/d="(M-?(?:210|200|330)[^"]*)"/)?.[1];
  assert.ok(strokes(52, "de")?.startsWith("M-210"), "Z");
  assert.ok(strokes(52, "en")?.startsWith("M-330"), "W");
  assert.ok(strokes(56, "de")?.startsWith("M-200"), "N");
  assert.ok(corner(56, "en").includes(INDEX[11]), "J");
});

test("two suit colours: clubs like spades, diamonds like hearts", () => {
  const { spades, hearts, diamonds, clubs } = SUIT_COLORS;
  assert.equal(clubs, spades);
  assert.equal(diamonds, hearts);
  assert.notEqual(hearts, spades);
  Object.values(SUIT_COLORS).forEach((color, suit) => {
    for (const id of [suit * 13, suit * 13 + 11, 52 + suit, 56 + suit]) {
      assert.ok(cardSvg(id).includes(color), `card ${id}`);
    }
  });
});

test("court cards use the dark blue, not the lilac one of the source", () => {
  for (let suit = 0; suit < 4; suit++) {
    for (const rank of [9, 10, 11]) {
      const svg = cardSvg(suit * 13 + rank);
      assert.ok(svg.includes("#17377a") && !/#44F\b/i.test(svg), `card ${suit * 13 + rank}`);
    }
  }
});

test("every file under assets/ is listed in LICENSES.md", () => {
  const assets = fileURLToPath(new URL("../../assets/", import.meta.url));
  const licenses = readFileSync(`${assets}LICENSES.md`, "utf8");
  const files = readdirSync(assets, { recursive: true, encoding: "utf8" })
    .map((name) => name.replaceAll("\\", "/"))
    .filter((name) => statSync(assets + name).isFile() && name !== "LICENSES.md");
  // The 52 faces are listed with one pattern.
  const face = /^cards\/revk\/[2-9TJQKA][SHDC]\.svg$/;
  assert.equal(files.filter((name) => face.test(name)).length, 52);
  for (const name of files.filter((name) => !face.test(name))) {
    assert.ok(licenses.includes(name.split("/").pop()), name);
  }
});

test("the card back shows the buzzard, drawn with the same path as assets/bussard/head.svg (PRD 5.4, 5.7)", () => {
  const file = fs.readFileSync(new URL("../../assets/bussard/head.svg", import.meta.url), "utf8");
  const path = /\sd="([^"]+)"/.exec(file)?.[1].split(/\s+/).filter(Boolean).join(" ");
  assert.equal(BUZZARD_HEAD, path);
  for (const theme of /** @type {const} */ (["navy", "darkgreen"])) {
    assert.ok(backSvg(theme).includes(BUZZARD_HEAD), theme);
    assert.doesNotMatch(backSvg(theme), /rotate\(/, "no rays of the old eye");
  }
});
