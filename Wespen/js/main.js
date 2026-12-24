/**
 * Entry point and view. `?seed=` makes the dice reproducible (tests), `?lang=` and `?theme=` preset settings.
 * Replace the dice demo by the game; keep logic in modules without DOM.
 */
import { APP_VERSION, LANGUAGE_OPTIONS, THEME_OPTIONS } from "./config.js";
import { deviceLanguage, translator } from "./i18n.js";
import { createRng } from "./rng.js";
import { createStorage } from "./storage.js";

const query = new URLSearchParams(location.search);
const storage = createStorage();
const settings = storage.loadSettings();
settings.theme = THEME_OPTIONS.find((theme) => theme === query.get("theme")) ?? settings.theme;
settings.language = LANGUAGE_OPTIONS.find((language) => language === query.get("lang")) ?? settings.language;
const seed = query.has("seed") ? Number(query.get("seed")) : crypto.getRandomValues(new Uint32Array(1))[0];
const rng = createRng(seed);

/** @param {string} id */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

function render() {
  const language = settings.language ?? deviceLanguage();
  const t = translator(language);
  document.documentElement.lang = language;
  document.documentElement.dataset.theme = settings.theme;
  for (const element of document.querySelectorAll("[data-text]")) {
    element.textContent = t(/** @type {any} */ (element.getAttribute("data-text")));
  }
  for (const element of document.querySelectorAll("[data-label]")) {
    element.setAttribute("aria-label", t(/** @type {any} */ (element.getAttribute("data-label"))));
  }
  byId("version").textContent = APP_VERSION;
}

byId("rollButton").addEventListener("click", () => {
  byId("result").textContent = String(rng.int(6) + 1);
});
byId("themeButton").addEventListener("click", () => {
  settings.theme = settings.theme === "navy" ? "darkgreen" : "navy";
  storage.saveSettings(settings);
  render();
});
byId("languageButton").addEventListener("click", () => {
  settings.language = (settings.language ?? deviceLanguage()) === "de" ? "en" : "de";
  storage.saveSettings(settings);
  render();
});
render();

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
