import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS } from "../../js/config.js";
import { createStorage } from "../../js/storage.js";

const memory = () => {
  /** @type {Map<string, string>} */
  const items = new Map();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
};

test("settings are saved and loaded", () => {
  const backend = memory();
  const storage = createStorage(() => backend);
  storage.saveSettings({ theme: "darkgreen", language: "en" });
  assert.deepEqual(storage.loadSettings(), { theme: "darkgreen", language: "en" });
});

test("a failing or broken storage gives the defaults", () => {
  const throwing = createStorage(() => { throw new Error("blocked"); });
  assert.deepEqual(throwing.loadSettings(), { ...DEFAULT_SETTINGS });
  throwing.saveSettings({ theme: "navy", language: null });
  const backend = memory();
  backend.setItem("x", "y");
  const broken = createStorage(() => ({ getItem: () => "{not json", setItem: () => {} }));
  assert.deepEqual(broken.loadSettings(), { ...DEFAULT_SETTINGS });
});
