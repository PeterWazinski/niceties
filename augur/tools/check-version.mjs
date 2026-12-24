// Checks before a merge to main (PRD 7, implementation.md rule 4): if shipped files changed compared with a base
// commit, the service worker VERSION must be higher than in the base; VERSION and APP_VERSION must be equal.
// Usage: node tools/check-version.mjs [base]   (default origin/main; run inside augur/, needs git history)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "origin/main";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const versionIn = (source) => /const VERSION = "(\d+)";/.exec(source)?.[1];

/** Files that reach the player: everything except tests, tools, design documents and project files. */
const shipped = (file) => !/^(tests|tools|design|node_modules)\//.test(file)
  && !/^(package(-lock)?\.json|playwright\.config\.js|jsconfig\.json|.*\.md|\.gitignore|augur\.code-workspace)$/.test(file);

const now = versionIn(readFileSync("sw.js", "utf8"));
const app = /export const APP_VERSION = "(\d+)";/.exec(readFileSync("js/config.js", "utf8"))?.[1];
const problems = [];
if (!now) problems.push("sw.js has no VERSION");
if (now !== app) problems.push(`VERSION in sw.js (${now}) differs from APP_VERSION in js/config.js (${app})`);

let diff;
try {
  diff = git("diff", "--name-only", `${base}...HEAD`, "--relative", "--", ".");
} catch {
  // No such base (e.g. a new repository without main yet): nothing to compare with.
  console.log(`check-version: ${base} not found, only VERSION = APP_VERSION checked`);
  diff = "";
}
const changed = diff.split("\n").filter(Boolean).filter(shipped);
let before;
try { before = versionIn(git("show", `${base}:augur/sw.js`)); } catch { before = undefined; }
if (changed.length && before !== undefined && !(Number(now) > Number(before))) {
  problems.push(`shipped files changed since ${base} (${changed.slice(0, 5).join(", ")}${changed.length > 5 ? ", …" : ""}),`
    + ` but VERSION is still ${now} (${base}: ${before}); raise VERSION in sw.js and APP_VERSION in js/config.js`);
}

if (problems.length) {
  for (const problem of problems) console.error(`check-version: ${problem}`);
  process.exit(1);
}
console.log(`check-version: ok (VERSION ${now}${before !== undefined ? `, ${base}: ${before}` : ""}, ${changed.length} shipped files changed)`);
