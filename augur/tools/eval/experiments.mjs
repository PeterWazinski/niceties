/**
 * The long runs of the bot validation (PRD 4.5 and 4.6), read by design/bot-eval.ipynb.
 * `node tools/eval/experiments.mjs variants` decides which search variant the levels use;
 * after entering the choice in js/bots/profiles.js, `... levels` checks levels and styles.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tool = fileURLToPath(new URL("../bot-eval.mjs", import.meta.url));
const out = (/** @type {string} */ name) => fileURLToPath(new URL(`../out/${name}.csv`, import.meta.url));

const variants = (/** @type {string} */ level) => ["A", "B", "C", "D"].map((v) => `${level}:balanced:${v}`).join(",");
const styles = (/** @type {string} */ level) =>
  ["cautious", "balanced", "aggressive", "balanced"].map((style) => `${level}:${style}`).join(",");

/** name → [contestants, games] */
const GROUPS = {
  variants: {
    "h8-intermediate": [variants("intermediate"), 1000],
  },
  levels: {
    "h1-levels": ["beginner,intermediate,expert,intermediate", 1000],
    "h3-beginner": ["beginner,intermediate,intermediate,intermediate", 600],
  },
  // Put off: the styles and the variants at the expert budget (implementation.md, phase 6).
  later: {
    "h8-expert": [variants("expert"), 500],
    "h4-beginner": [styles("beginner"), 4000],
    "h4-intermediate": [styles("intermediate"), 1000],
    "h4-expert": [styles("expert"), 500],
  },
};

const [group, ...only] = process.argv.slice(2);
const experiments = GROUPS[/** @type {keyof typeof GROUPS} */ (group)];
if (!experiments) throw new Error(`usage: experiments.mjs ${Object.keys(GROUPS).join("|")} [name ...]`);
for (const [name, [bots, games]] of Object.entries(experiments)) {
  if (only.length && !only.includes(name)) continue;
  console.log(`== ${name}: ${games} games of ${bots}`);
  execFileSync(process.execPath, [tool, "--bots", String(bots), "--games", String(games), "--out", out(name)],
    { stdio: "inherit" });
}
