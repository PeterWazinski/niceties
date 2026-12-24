import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION } from "../../js/config.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

const precache = () => {
  const list = /const PRECACHE = \[([\s\S]*?)\];/.exec(read("sw.js"));
  assert.ok(list, "PRECACHE not found");
  return [...list[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
};

/** What index.html, the manifest and the module graph refer to. */
function usedFiles() {
  const files = new Set(["index.html"]);
  const queue = [];
  for (const [, ref] of read("index.html").matchAll(/(?:href|src)="([^":]+)"/g)) {
    files.add(ref);
    queue.push(ref);
  }
  for (const icon of JSON.parse(read("manifest.webmanifest")).icons) files.add(icon.src);
  while (queue.length) {
    const file = queue.pop();
    if (file.endsWith(".css")) {
      // Fonts and pictures of the style sheets (PRD 5.7): url("../assets/...").
      for (const [, ref] of read(file).matchAll(/url\("(\.{1,2}\/[^"]+)"\)/g)) {
        files.add(path.posix.normalize(path.posix.join(path.posix.dirname(file), ref)));
      }
      continue;
    }
    if (!file.endsWith(".js")) continue;
    // Types are only imported in comments.
    const source = read(file).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    for (const [, ref] of source.matchAll(/(?:from\s+|import\s+|new URL\()\s*"(\.{1,2}\/[^"]+)"/g)) {
      const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(file), ref));
      if (!files.has(dependency)) {
        files.add(dependency);
        queue.push(dependency);
      }
    }
  }
  return files;
}

test("the precache list is exactly the set of files the app uses", () => {
  const list = precache();
  assert.equal(new Set(list).size, list.length, "no duplicates");
  assert.ok(list.includes("./"));
  assert.deepEqual(list.filter((file) => file !== "./").sort(), [...usedFiles()].sort());
  for (const file of list) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  assert.ok(list.includes("js/bots/bot.worker.js"));
});

test("sw.js has a version and only cleans up its own caches", () => {
  const source = read("sw.js");
  assert.match(source, /const VERSION = "\d+";/);
  assert.equal(/const VERSION = "(\d+)";/.exec(source)?.[1], APP_VERSION, "the settings show the version of the app");
  assert.match(source, /key\.startsWith\("augur-"\) && key !== CACHE/);
  assert.match(source, /new Request\(url, \{ cache: "reload" \}\)/);
  assert.doesNotMatch(source, /"\/[a-z]|https?:\/\//, "only relative addresses, the app lives in a sub-path");
});

test("manifest and icons", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.name, "Augur");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  const size = (file) => {
    const bytes = fs.readFileSync(path.join(ROOT, file));
    return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
  };
  for (const icon of manifest.icons) assert.equal(size(icon.src), icon.sizes, icon.src);
  assert.equal(size("icons/apple-touch-icon.png"), "180x180");
  const page = read("index.html");
  assert.match(page, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(page, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/);
});
