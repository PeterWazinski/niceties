import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sumStings, stingsOf } from "../../js/cards.js";
import { TEXTS } from "../../js/i18n.js";
import { RULES } from "../../js/rules-text.js";
import { apply, createGame, waitingFor } from "../../js/state.js";
import { buildRules } from "../../tools/build-rules.mjs";

const blocks = (language) => RULES[language].flatMap((section) => section.blocks);

test("the built rules are up to date (npm run build:rules)", () => {
  assert.equal(fs.readFileSync(new URL("../../js/rules-text.js", import.meta.url), "utf8"), buildRules());
});

test("both languages have the same sections, lists and examples", () => {
  const shape = (language) => RULES[language].map(({ blocks: all }) => all.map((block) => {
    if (block.type === "p") return "p";
    if (block.type === "ul" || block.type === "ol") return [block.type, block.items.length];
    return block;
  }));
  assert.deepEqual(shape("en"), shape("de"));
  assert.ok(RULES.de.length >= 8);
});

test("every example is what the rules of the game do, and costs what the text says", () => {
  for (const language of ["de", "en"]) {
    const costs = [];
    for (const block of blocks(language).filter(({ type }) => type === "example")) {
      const start = apply(createGame(1, block.played.length), { type: "next" });
      let state = { ...start, rows: block.before, hands: block.played.map((card) => [card]) };
      for (const [player, card] of block.played.entries()) state = apply(state, { type: "choose", player, card });
      while (state.phase !== "CHOOSE") {
        const [player] = waitingFor(state);
        state = apply(state, player === undefined ? { type: "next" } : { type: "chooseRow", player, row: block.row });
      }
      assert.deepEqual(state.rows, block.after);
      costs.push(sumStings(state.nests.flat()));
    }
    assert.deepEqual(costs, [0, 7, 12, 1]);
    const text = JSON.stringify(RULES[language]);
    assert.match(text, language === "de" ? /7 Stiche.*12 Stiche.*einen Stich/ : /7 stings.*12 stings.*one sting/);
  }
});

test("the sample cards show 1, 2, 3, 5 and 7 wasps", () => {
  const { cards } = blocks("de").find(({ type }) => type === "cards");
  assert.deepEqual(cards.map(stingsOf), [1, 2, 3, 5, 7]);
});

test("no names or terms of the reference game (PRD 8)", () => {
  assert.doesNotMatch(JSON.stringify([RULES, TEXTS]), /amigo|6 nimmt|take 6|hornoch|rindvie|bull/i);
});
