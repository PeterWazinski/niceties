import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { COLUMNS, entryProfile, parseEntry } from "../../tools/eval/game.js";

const TOOL = fileURLToPath(new URL("../../tools/bot-eval.mjs", import.meta.url));

/** Runs the tool; returns the CSV rows as objects, without the measured time. */
function simulate(...args) {
  const folder = mkdtempSync(join(tmpdir(), "augur-eval-"));
  try {
    const out = join(folder, "run.csv");
    execFileSync(process.execPath, [TOOL, ...args, "--out", out], { stdio: "pipe" });
    const [header, ...lines] = readFileSync(out, "utf8").trim().split("\n").map((line) => line.split(","));
    assert.deepEqual(header, COLUMNS);
    return lines.map((line) => Object.fromEntries(header.map((name, i) => [name, line[i]])
      .filter(([name]) => name !== "ms")));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const ARGS = ["--bots", "beginner,expert,beginner,expert", "--games", "52", "--rounds", "3",
  "--rollouts", "60", "--seed", "7"];

test("bot-eval writes one row per game, round and seat, and experts score more than beginners", () => {
  const rows = simulate(...ARGS);
  assert.equal(rows.length, 52 * 3 * 4);
  // Every contestant sits on every seat equally often.
  for (const entry of ["0", "1", "2", "3"]) {
    for (const seat of ["0", "1", "2", "3"]) {
      assert.equal(rows.filter((row) => row.entry === entry && row.seat === seat && row.round === "1").length, 13);
    }
  }
  const last = rows.filter((row) => row.round === "3");
  const mean = (level) => {
    const totals = last.filter((row) => row.level === level).map((row) => Number(row.total));
    return totals.reduce((sum, total) => sum + total, 0) / totals.length;
  };
  assert.ok(mean("expert") > mean("beginner"), `${mean("expert")} against ${mean("beginner")}`);
  assert.deepEqual(simulate(...ARGS, "--workers", "2"), rows, "same seed, same games");
});

test("contestants: variants and budget", () => {
  assert.deepEqual(parseEntry("expert:cautious:C"), { level: "expert", style: "cautious", variant: "C" });
  assert.throws(() => parseEntry("expert:reckless"));
  const basis = entryProfile(parseEntry("intermediate:balanced:A"), 100);
  assert.equal(basis.bid.method, "heuristic");
  assert.equal(basis.play.inference, "none");
  assert.equal(basis.play.rollouts, 100);
  assert.equal(entryProfile(parseEntry("beginner"), 100).play.rollouts, 0);
});
