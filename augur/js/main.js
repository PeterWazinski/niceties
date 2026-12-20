/**
 * Entry point. The address may preset settings (`?rounds=3&level=beginner&theme=darkgreen&lang=en`);
 * `seed`, `speed=instant` and `auto=1` (a bot plays for you) are meant for tests.
 */
/** @import { Settings } from "./types" */
import { DEFAULT_SETTINGS, LEVEL_OPTIONS, ROUND_OPTIONS, SPEED_OPTIONS, THEME_OPTIONS, WIZARD_LEAD_OPTIONS } from "./config.js";
import { createController } from "./controller.js";
import { createStorage } from "./storage.js";

const query = new URLSearchParams(location.search);
const storage = createStorage();
/** @type {Settings} */
const settings = { ...DEFAULT_SETTINGS, ...storage.loadSettings() };

/** @template T @param {string} name @param {readonly T[]} options @returns {T | undefined} */
const pick = (name, options) => options.find((option) => String(option) === query.get(name));

settings.rounds = pick("rounds", ROUND_OPTIONS) ?? settings.rounds;
settings.level = pick("level", LEVEL_OPTIONS) ?? settings.level;
settings.wizardLead = pick("wizardLead", WIZARD_LEAD_OPTIONS) ?? settings.wizardLead;
settings.speed = pick("speed", SPEED_OPTIONS) ?? settings.speed;
settings.theme = pick("theme", THEME_OPTIONS) ?? settings.theme;
settings.language = pick("lang", /** @type {const} */ (["de", "en"])) ?? settings.language;
if (query.get("dealerRule") === "off") settings.dealerRule = false;
if (query.get("dealerRule") === "on") settings.dealerRule = true;
if (query.get("headband") === "on") settings.headband = true;
if (query.get("headband") === "off") settings.headband = false;

const seed = query.has("seed") ? Number(query.get("seed")) : null;
const controller = createController({
  settings, seed, storage, instant: query.get("speed") === "instant", auto: query.get("auto") === "1",
});
// Tests read the state through this.
Object.defineProperty(window, "augur", { value: controller });

// Offline support: the service worker caches the app (needs https or localhost).
const secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
if ("serviceWorker" in navigator && navigator.serviceWorker && secure) {
  // A new version takes over at once: reload once, so that it shows now and not on the next
  // start. Not on the first visit, and never twice. The game is saved after every move.
  let controlled = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!controlled) {
      controlled = true;
      return;
    }
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register("sw.js").catch(() => {
    // Offline support is optional.
  });
}
