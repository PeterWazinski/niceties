/** The page's side of the bots: asks the worker, and keeps moves slow enough to be followed. */
/** @import { BotView, Decision, Profile, Suit } from "../types" */
import { decide } from "./bot.js";

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {{ useWorker?: boolean, delay?: () => number, startTimeout?: number }} [options] without a worker
 *   the bots run in the calling thread (tests); `delay` is the least time per decision in ms;
 *   `startTimeout` is how long a new worker may take to report that it runs
 */
export function createBotClient({ useWorker = typeof Worker !== "undefined", delay = () => 0, startTimeout = 5000 } = {}) {
  /** Started with the first question, not before. @type {Worker | null} */
  let worker = null;
  let broken = !useWorker;
  /** @type {Map<number, { args: Parameters<typeof decide>, resolve: (value: any) => void, reject: (error: Error) => void }>} */
  const waiting = new Map();
  let lastId = 0;
  /** Runs until the worker has reported. @type {ReturnType<typeof setTimeout> | undefined} */
  let starting;

  function stop() {
    clearTimeout(starting);
    worker?.terminate();
    worker = null;
  }

  /** If the worker cannot run, the bots think in the page instead: slower to react, but the game goes on. */
  function fallBack() {
    broken = true;
    stop();
    for (const { args, resolve, reject } of waiting.values()) {
      try {
        resolve(decide(...args));
      } catch (error) {
        reject(/** @type {Error} */ (error));
      }
    }
    waiting.clear();
  }

  function start() {
    const started = new Worker(new URL("./bot.worker.js", import.meta.url), { type: "module" });
    // WebKit can fail to run a worker without any error: it then never reports, and nothing answers.
    starting = setTimeout(fallBack, startTimeout);
    started.addEventListener("message", ({ data }) => {
      if (data.ready) return clearTimeout(starting);
      const request = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) request?.reject(new Error(data.error));
      else request?.resolve(data.value);
    });
    started.addEventListener("error", (event) => {
      event.preventDefault();
      if (worker === started) fallBack();
    });
    return started;
  }

  /** @param {Parameters<typeof decide>} args */
  function compute(...args) {
    if (broken) return Promise.resolve().then(() => decide(...args));
    return new Promise((resolve, reject) => {
      const [decision, view, profile, seed] = args;
      const id = ++lastId;
      waiting.set(id, { args, resolve, reject });
      try {
        worker ??= start();
        worker.postMessage({ id, decision, view, profile, seed });
      } catch {
        fallBack();
      }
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
    /** Drops questions of a game that is over; their answers never come. */
    reset() {
      if (!waiting.size) return;
      waiting.clear();
      stop();
    },
    close: stop,
  };
}
