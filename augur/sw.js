// Service worker: makes the game load and play offline (PRD 7).
// All app files are cached when the worker installs; afterwards they are served cache-first and
// refreshed in the background. Bump VERSION whenever a shipped file changes: the new worker caches
// every file fresh from the network and takes over at once; main.js then reloads the page once.
const VERSION = "8";
// ?v=... only exists for the update test; a normal registration uses VERSION.
const CACHE = "augur-v" + (new URL(self.location.href).searchParams.get("v") || VERSION);

const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/base.css",
  "css/themes.css",
  "js/bots/bot-client.js",
  "js/bots/bot.js",
  "js/bots/bot.worker.js",
  "js/bots/headband.js",
  "js/bots/heuristics.js",
  "js/bots/profiles.js",
  "js/bots/search/bidding.js",
  "js/bots/search/determinize.js",
  "js/bots/search/endgame.js",
  "js/bots/search/evaluate.js",
  "js/bots/search/inference.js",
  "js/bots/search/ismcts.js",
  "js/bots/search/pimc.js",
  "js/bots/search/rollout.js",
  "js/bots/search/sim.js",
  "js/bots/search/world.js",
  "js/bots/view.js",
  "js/cardart-data.js",
  "js/cardart.js",
  "js/cards.js",
  "js/config.js",
  "js/controller.js",
  "js/deal.js",
  "js/dialogs.js",
  "js/i18n.js",
  "js/main.js",
  "js/rng.js",
  "js/rules-text.js",
  "js/rules.js",
  "js/scoring.js",
  "js/state.js",
  "js/storage.js",
  "js/view.js",
  "assets/bussard/feather-open.svg",
  "assets/bussard/feather.svg",
  "assets/bussard/head.svg",
  "assets/symbols/cup.svg",
  "assets/symbols/new-game.svg",
  "assets/fonts/cormorant-sc-latin-700-normal.woff2",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  // cache: "reload" skips the browser's HTTP cache (GitHub Pages lets it keep files about ten
  // minutes), so a new version never caches a stale file of the old one.
  const fresh = PRECACHE.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("augur-") && key !== CACHE)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(respond(event, request, url));
});

async function respond(event, request, url) {
  const cache = await caches.open(CACHE);
  // Without the query string: the page is opened as index.html?seed=... in tests.
  const key = new Request(url.origin + url.pathname);
  const cached = await cache.match(key);
  const refresh = fetch(request).then((response) => {
    if (response && response.ok && response.type === "basic") cache.put(key, response.clone());
    return response;
  }).catch(() => null);
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  const response = await refresh;
  if (response) return response;
  // Offline and not cached: a navigation falls back to the app shell.
  if (request.mode === "navigate") {
    const shell = await cache.match(new Request(new URL("./", self.location).href));
    if (shell) return shell;
  }
  return new Response("offline", { status: 503, statusText: "offline" });
}
