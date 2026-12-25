/**
 * Makes a project out of a fresh copy of the template (run once, inside the copy):
 *
 *   node tools/init.mjs <slug> "<Title>"
 *
 * - replaces __SLUG__ (folder name, cache and storage prefix) and __TITLE__ in all text files,
 * - writes the GitHub Actions workflow from ci/workflow.yml: at the repository root as
 *   .github/workflows/<slug>.yml (project in a folder, e.g. niceties) or .github/workflows/ci.yml
 *   (project is the repository),
 * - removes ci/, TEMPLATE.md and this script.
 * Git identity for the baseline commits: from `git config user.name/user.email`.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [slug, title] = process.argv.slice(2);
if (!slug || !title || !/^[a-z][a-z0-9-]*$/.test(slug)) {
  console.error('usage: node tools/init.mjs <slug: lowercase, digits, dashes> "<Title>"');
  process.exit(1);
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const here = process.cwd();
const root = git("rev-parse", "--show-toplevel");
const dir = path.relative(root, here).split(path.sep).join("/") || ".";
const inFolder = dir !== ".";
const workflow = inFolder ? `${slug}.yml` : "ci.yml";
const values = {
  __SLUG__: slug,
  __TITLE__: title,
  __DIR__: dir,
  __PATHS__: inFolder ? `${dir}/**` : "**",
  __WORKFLOW__: workflow,
  __GIT_NAME__: git("config", "user.name"),
  __GIT_EMAIL__: git("config", "user.email"),
};
const replace = (text) => Object.entries(values).reduce((out, [key, value]) => out.split(key).join(value), text);

const TEXT = /\.(html|css|js|mjs|json|webmanifest|md|yml|ts)$/;
/** @param {string} folder */
function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", ".git", "ci"].includes(entry.name)) walk(file);
    } else if (TEXT.test(entry.name) && file !== path.join(here, "tools", "init.mjs")) {
      const text = fs.readFileSync(file, "utf8");
      const next = replace(text);
      if (next !== text) fs.writeFileSync(file, next);
    }
  }
}
walk(here);

const target = path.join(root, ".github", "workflows", workflow);
if (fs.existsSync(target)) throw new Error(`${target} exists already`);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, replace(fs.readFileSync(path.join(here, "ci", "workflow.yml"), "utf8")));
fs.rmSync(path.join(here, "ci"), { recursive: true });
fs.rmSync(path.join(here, "tools", "init.mjs"));
fs.rmSync(path.join(here, "TEMPLATE.md"), { force: true });
console.log(`${title}: project ready in ${dir}, workflow ${path.relative(root, target)}.`);
console.log("Next: npm install, node tools/make-icons.mjs, npm test, commit, push.");
