/**
 * Entry point. For tests: `?seed=` makes the game reproducible, `?lang=` presets the language,
 * `?speed=slow|fast|instant` changes the pace and `?auto` lets a bot play for the human.
 */
import { LANGUAGE_OPTIONS, SPEED_OPTIONS } from "./config.js";
import { createController } from "./controller.js";
import { createStorage } from "./storage.js";

const query = new URLSearchParams(location.search);
const storage = createStorage();
const settings = storage.loadSettings();
settings.speed = SPEED_OPTIONS.find((speed) => speed === query.get("speed")) ?? settings.speed;
settings.language = LANGUAGE_OPTIONS.find((language) => language === query.get("lang")) ?? settings.language;

const game = createController({
  settings,
  storage,
  seed: query.has("seed") ? Number(query.get("seed")) : null,
  instant: query.get("speed") === "instant",
  auto: query.has("auto"),
});
// Tests look at the state; `?test` allows that for a stored game.
if (query.has("seed") || query.has("test")) Object.assign(globalThis, { wespen: game });

// Offline support (needs https or localhost). A new version reloads the page once when it takes over.
const secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
if ("serviceWorker" in navigator && secure) {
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
