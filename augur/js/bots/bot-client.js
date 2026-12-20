/** The page's side of the bots: asks the worker, and keeps moves slow enough to be followed. */
/** @import { BotView, Decision, Profile, Suit } from "../types" */
import { decide } from "./bot.js";

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {{ useWorker?: boolean, delay?: () => number }} [options] without a worker the bots run in
 *   the calling thread (tests); `delay` is the least time per decision in ms
 */
export function createBotClient({ useWorker = typeof Worker !== "undefined", delay = () => 0 } = {}) {
  const worker = useWorker ? new Worker(new URL("./bot.worker.js", import.meta.url), { type: "module" }) : null;
  /** @type {Map<number, { resolve: (value: any) => void, reject: (error: Error) => void }>} */
  const waiting = new Map();
  let lastId = 0;

  worker?.addEventListener("message", ({ data }) => {
    const request = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) request?.reject(new Error(data.error));
    else request?.resolve(data.value);
  });
  worker?.addEventListener("error", (event) => {
    for (const request of waiting.values()) request.reject(new Error(event.message || "bot worker failed"));
    waiting.clear();
  });

  /** @param {Decision} decision @param {BotView} view @param {Profile} profile @param {number} seed */
  function compute(decision, view, profile, seed) {
    if (!worker) return Promise.resolve().then(() => decide(decision, view, profile, seed));
    return new Promise((resolve, reject) => {
      const id = ++lastId;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, decision, view, profile, seed });
    });
  }

  return {
    /**
     * @param {Decision} decision @param {BotView} view @param {Profile} profile @param {number} seed
     * @returns {Promise<Suit | number>}
     */
    async decide(decision, view, profile, seed) {
      // Thinking time counts towards the delay.
      const [value] = await Promise.all([compute(decision, view, profile, seed), sleep(delay())]);
      return value;
    },
    close: () => worker?.terminate(),
  };
}
