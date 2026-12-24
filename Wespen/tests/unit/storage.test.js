import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { apply, createGame, hasBegun } from "../../js/state.js";
import { createStorage, KEYS } from "../../js/storage.js";

function memory() {
  /** @type {Map<string, string>} */
  const items = new Map();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}
const game = () => apply(createGame(1), { type: "next" });

test("settings are saved and loaded", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  assert.deepEqual(storage.loadSettings(), { ...DEFAULT_SETTINGS });
  const mine = { counter: false, level: "hard", speed: "slow", language: "en" };
  storage.saveSettings(mine);
  assert.deepEqual(storage.loadSettings(), mine);
});

test("unknown or impossible settings are ignored one by one", () => {
  const backend = memory();
  backend.setItem(KEYS.settings, JSON.stringify({ counter: "yes", level: "extreme", speed: "fast", language: "fr", theme: "navy" }));
  assert.deepEqual(createStorage(() => backend).loadSettings(), { ...DEFAULT_SETTINGS, speed: "fast" });
});

test("a game is saved and loaded; anything else gives null", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  assert.equal(storage.loadGame(), null);
  storage.saveGame(game());
  assert.deepEqual(storage.loadGame(), game());
  for (const broken of ["{", "[]", "7", '{"version":1}', JSON.stringify({ ...game(), level: "x" }), JSON.stringify({ ...game(), rows: [] }), JSON.stringify(createGame(1, 3))]) {
    backend.setItem(KEYS.game, broken);
    assert.equal(storage.loadGame(), null, broken.slice(0, 30));
  }
});

test("results are collected, but not without end", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  for (let i = 0; i < 505; i++) storage.addResult({ ...game(), seed: i });
  const results = JSON.parse(backend.items.get(KEYS.results));
  assert.equal(results.length, 500);
  assert.equal(results.at(-1).seed, 504);
});

test("a blocked storage gives the defaults and does not throw", () => {
  const storage = createStorage(() => { throw new Error("blocked"); });
  assert.deepEqual(storage.loadSettings(), { ...DEFAULT_SETTINGS });
  storage.saveSettings({ ...DEFAULT_SETTINGS });
  storage.saveGame(game());
  storage.addResult(game());
  assert.equal(storage.loadGame(), null);
});

test("a game has begun when the human has played, not when the bots have chosen", () => {
  let state = game();
  for (const player of [1, 2, 3]) state = apply(state, { type: "choose", player, card: state.hands[player][0] });
  assert.equal(hasBegun(state), false);
  assert.equal(hasBegun(apply(state, { type: "choose", player: 0, card: state.hands[0][0] })), true);
});
