/**
 * Bot simulator (PRD 4.5): plays rounds between four bots with the modules of the game and prints the mean stings per
 * round and paired comparisons. Seeds are fixed: the same call gives the same numbers, and calls with the same seed
 * deal the same cards. Usage, inside the project folder:
 *
 *   node tools/bot-eval.mjs --bots easy,medium,hard,random --rounds 2000 [--seed 1] [--out file.csv]
 *
 * Bots: easy, medium, hard, a number of simulations, `estimate` (the quick estimate alone: the test player of H2) or
 * `random`. The seats rotate from round to round.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMainThread, Worker, workerData, parentPort } from "node:worker_threads";
import { SIMULATIONS } from "../js/config.js";
import { playRound } from "./eval/round.js";

/** Normal approximation; with thousands of rounds that is close enough. */
export function compare(a, b) {
  const difference = a.map((value, i) => value - b[i]);
  const mean = difference.reduce((sum, value) => sum + value, 0) / difference.length;
  const variance = difference.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (difference.length - 1);
  return { mean, z: mean / Math.sqrt(variance / difference.length) };
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) await main();
else if (!isMainThread) {
  const { bots, seed, from, to } = workerData;
  const rows = [];
  for (let round = from; round < to; round++) rows.push(playRound(bots, seed + round, round));
  parentPort?.postMessage(rows);
}

async function main() {
  const { values } = parseArgs({ options: {
    bots: { type: "string", default: "easy,medium,hard,random" }, rounds: { type: "string", default: "400" },
    seed: { type: "string", default: "1" }, out: { type: "string" },
  } });
  const names = values.bots.split(",");
  if (names.length !== 4) throw new Error("--bots needs exactly four bots");
  const bots = names.map((name) => SIMULATIONS[name] ?? (name === "random" ? -1 : name === "estimate" ? 0 : Number(name)));
  if (bots.some(Number.isNaN)) throw new Error("unknown bot");
  const rounds = Number(values.rounds);
  const threads = Math.min(rounds, availableParallelism());
  const parts = await Promise.all(Array.from({ length: threads }, (_, i) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: {
      bots, seed: Number(values.seed), from: Math.floor((rounds * i) / threads), to: Math.floor((rounds * (i + 1)) / threads),
    } });
    worker.on("message", resolve);
    worker.on("error", reject);
  })));
  const rows = parts.flat();
  const column = (i) => rows.map((row) => row[i]);
  names.forEach((name, i) => {
    const all = column(i);
    const mean = all.reduce((sum, value) => sum + value, 0) / all.length;
    const deviation = Math.sqrt(all.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (all.length - 1));
    const next = i < 3 ? compare(all, column(i + 1)) : null;
    console.log(`${name.padEnd(9)} ${mean.toFixed(2)} stings per round, deviation ${deviation.toFixed(1)}`
      + (next ? `, against the next: ${next.mean > 0 ? "+" : ""}${next.mean.toFixed(2)} (z ${next.z.toFixed(1)})` : ""));
  });
  if (values.out) {
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, `${names.map((name, i) => `${i}_${name}`).join(",")}\n${rows.map((row) => row.join(",")).join("\n")}\n`);
  }
}
