/**
 * Bot simulator (PRD 4.5): plays games between four bots and writes one CSV row per game, round and
 * seat. Seeds are fixed and the budget counts rollouts, so a run can be repeated exactly (only the
 * column `ms` depends on the computer).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { COLUMNS, parseEntry, playGame } from "./eval/game.js";

const HELP = `Usage: npm run bot-eval -- [options]
  --bots a,b,c,d     four contestants as level[:style[:variant]]
                     (beginner|intermediate|expert, cautious|balanced|aggressive, A|B|C|D)
  --games N          number of games, a multiple of 4 rotates everybody through all seats (default 100)
  --rounds N         3, 10 or 15 (default 15)
  --seed N           first seed (default 1)
  --rollouts N       replaces the rollout budget of all searching bots
  --dealer-rule off  last bidder may bid freely
  --wizard-lead free rule after a led wizard
  --workers N        parallel threads (default: cores - 1)
  --out FILE         CSV file (default tools/out/bot-eval.csv)`;

if (isMainThread) await main();
else parentPort?.on("message", (game) => parentPort?.postMessage(playGame(workerData, game)));

async function main() {
  const { values } = parseArgs({
    options: {
      bots: { type: "string", default: "beginner,intermediate,expert,intermediate" },
      games: { type: "string", default: "100" },
      rounds: { type: "string", default: "15" },
      seed: { type: "string", default: "1" },
      rollouts: { type: "string" },
      "dealer-rule": { type: "string", default: "on" },
      "wizard-lead": { type: "string", default: "nextSuit" },
      workers: { type: "string", default: String(Math.max(1, availableParallelism() - 1)) },
      out: { type: "string", default: fileURLToPath(new URL("./out/bot-eval.csv", import.meta.url)) },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return console.log(HELP);

  const entries = values.bots.split(",").map(parseEntry);
  if (entries.length !== 4) throw new Error("--bots needs exactly four contestants");
  const config = {
    entries,
    rounds: Number(values.rounds),
    seed: Number(values.seed),
    rollouts: values.rollouts === undefined ? undefined : Number(values.rollouts),
    dealerRule: values["dealer-rule"] !== "off",
    wizardLead: values["wizard-lead"] === "free" ? /** @type {const} */ ("free") : /** @type {const} */ ("nextSuit"),
  };
  const games = Number(values.games);
  const workers = Math.min(games, Number(values.workers));
  const start = Date.now();

  /** @type {(string | number)[][][]} */
  const results = new Array(games);
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: workers }, () => new Promise((finish, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: config });
    let current = -1;
    const give = () => {
      if (next === games) return void worker.terminate().then(finish);
      current = next++;
      worker.postMessage(current);
    };
    worker.on("error", fail);
    worker.on("message", (rows) => {
      results[current] = rows;
      if (++done % 25 === 0 || done === games) {
        console.log(`${done}/${games} games, ${Math.round((Date.now() - start) / 1000)}s`);
      }
      give();
    });
    give();
  })));

  const file = resolve(values.out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, [COLUMNS, ...results.flat()].map((row) => row.join(",")).join("\n") + "\n");
  console.log(`written ${file}`);
}
