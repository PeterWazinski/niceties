/** Runs the bots off the main thread, so that animations stay smooth while they think. */
/** @import { BotView } from "../types" */
import { decideCard } from "./bot.js";

self.addEventListener("message", (/** @type {MessageEvent} */ event) => {
  const { id, view, simulations, seed } = /** @type {{ id: number, view: BotView, simulations: number, seed: number }} */ (event.data);
  try {
    self.postMessage({ id, card: decideCard(view, simulations, seed) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
});
