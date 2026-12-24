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

/** What index.html, the manifest, the style sheets and the module graph refer to. */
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
});

test("sw.js has a version equal to APP_VERSION and only cleans up its own caches", () => {
  const source = read("sw.js");
  assert.equal(/const VERSION = "(\d+)";/.exec(source)?.[1], APP_VERSION, "the page shows the version of the app");
  assert.match(source, /key\.startsWith\("[^"]+-"\)/);
});

test("every file under assets/ is named in LICENSES.md", () => {
  const licenses = read("assets/LICENSES.md");
  const files = fs.readdirSync(path.join(ROOT, "assets"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "LICENSES.md").map((entry) => entry.name);
  assert.ok(files.length > 0);
  for (const file of files) assert.ok(licenses.includes(file), file);
});

test("the installed iPad app starts 25 px below the status bar, as Augur does", () => {
  const css = read("css/base.css");
  assert.match(css, /@media \(display-mode: standalone\) and \(pointer: coarse\) \{\s*:root \{\s*--top-gap: 25px;/);
  assert.match(css, /--safe-top: env\(safe-area-inset-top, 0px\)/);
  assert.match(css, /padding: max\(1rem, var\(--safe-top\) \+ var\(--top-gap\)\)/);
  assert.match(read("index.html"), /viewport-fit=cover/);
});
