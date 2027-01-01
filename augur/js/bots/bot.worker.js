/** Runs the bots off the main thread, so that the page stays responsive while they think. */
/** @import { BotView, Decision, Profile } from "../types" */
import { decide } from "./bot.js";

self.addEventListener("message", (/** @type {MessageEvent} */ event) => {
  const { id, decision, view, profile, seed } =
    /** @type {{ id: number, decision: Decision, view: BotView, profile: Profile, seed: number }} */ (event.data);
  try {
    self.postMessage({ id, value: decide(decision, view, profile, seed) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
});

// Tells the page that the worker runs (bot-client.js).
self.postMessage({ ready: true });
