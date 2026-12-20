import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { apply, createGame } from "../../js/state.js";
import { createStorage, KEYS } from "../../js/storage.js";

function memory(entries = {}) {
  const data = new Map(Object.entries(entries));
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

test("a game and the settings come back as they were stored, under the prefix augur.", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  const state = apply(createGame(DEFAULT_SETTINGS, 5), { type: "next" });
  storage.saveGame(state);
  storage.saveSettings({ ...DEFAULT_SETTINGS, theme: "darkgreen" });
  assert.deepEqual(storage.loadGame(), state);
  assert.equal(storage.loadSettings().theme, "darkgreen");
  assert.ok([...backend.data.keys()].every((key) => key.startsWith("augur.")));
});

test("broken or impossible values are ignored", () => {
  const storage = createStorage(() => memory({
    [KEYS.game]: "{nonsense", [KEYS.settings]: '{"rounds":7,"level":"expert","theme":"pink"}',
  }));
  assert.equal(storage.loadGame(), null);
  assert.deepEqual(storage.loadSettings(), { level: "expert" });
  assert.equal(createStorage(() => memory({ [KEYS.game]: '{"version":1}' })).loadGame(), null);
});

test("finished games are collected for a later statistic", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  const state = { ...createGame(DEFAULT_SETTINGS, 9), totals: [1, 2, 3, 4] };
  storage.addResult(state);
  storage.addResult(state);
  const results = JSON.parse(backend.data.get(KEYS.results));
  assert.equal(results.length, 2);
  assert.deepEqual(results[0].totals, [1, 2, 3, 4]);
  assert.equal(results[0].seed, 9);
});

test("a storage that throws does no harm", () => {
  const storage = createStorage(() => {
    throw new Error("blocked");
  });
  storage.saveGame(createGame(DEFAULT_SETTINGS, 1));
  storage.addResult(createGame(DEFAULT_SETTINGS, 1));
  assert.equal(storage.loadGame(), null);
  assert.deepEqual(storage.loadSettings(), {});
});
