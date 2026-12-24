/** The page's side of the bots: asks the worker, or thinks in the page if there is none. */
/** @import { BotView, Card } from "../types" */
import { decideCard } from "./bot.js";

/** @typedef {{ args: [view: BotView, simulations: number, seed: number], resolve: (card: Card) => void, reject: (error: Error) => void }} Request */

/** @param {{ useWorker?: boolean }} [options] without a worker the bots run in the calling thread (tests) */
export function createBotClient({ useWorker = typeof Worker !== "undefined" } = {}) {
  /** Started with the first question, not before. @type {Worker | null} */
  let worker = null;
  let broken = !useWorker;
  /** @type {Map<number, Request>} */
  const waiting = new Map();
  let lastId = 0;

  function stop() {
    worker?.terminate();
    worker = null;
  }

  /** If the worker cannot run, the bots think in the page: the game goes on. */
  function fallBack() {
    broken = true;
    stop();
    for (const { args, resolve, reject } of waiting.values()) {
      try {
        resolve(decideCard(...args));
      } catch (error) {
        reject(/** @type {Error} */ (error));
      }
    }
    waiting.clear();
  }

  function start() {
    const started = new Worker(new URL("./bot.worker.js", import.meta.url), { type: "module" });
    started.addEventListener("message", ({ data }) => {
      const request = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) request?.reject(new Error(data.error));
      else request?.resolve(data.card);
    });
    started.addEventListener("error", (event) => {
      event.preventDefault();
      if (worker === started) fallBack();
    });
    return started;
  }

  return {
    /** @param {BotView} view @param {number} simulations @param {number} seed @returns {Promise<Card>} */
    decide(view, simulations, seed) {
      if (broken) return Promise.resolve().then(() => decideCard(view, simulations, seed));
      return new Promise((resolve, reject) => {
        const id = ++lastId;
        waiting.set(id, { args: [view, simulations, seed], resolve, reject });
        try {
          worker ??= start();
          worker.postMessage({ id, view, simulations, seed });
        } catch {
          fallBack();
        }
      });
    },
    /** Drops questions of a game that is over; their answers never come. */
    reset() {
      if (!waiting.size) return;
      waiting.clear();
      stop();
    },
  };
}
