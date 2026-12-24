import { defineConfig, devices } from "@playwright/test";

// Pick a port no other project in the same repository uses.
const PORT = 4180;

/** Specs that need only one browser. */
const DESKTOP_ONLY = /cards-visual\.spec\.js/;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  expect: { timeout: 15000 },
  fullyParallel: true,
  workers: 2,
  // No retries: a flaky test is fixed, not rerun.
  retries: 0,
  // On GitHub Actions failures also become annotations of the run (readable without logging in).
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  // Screenshot baselines exist for Linux only and are made on GitHub Actions ("[update-snapshots]" in the
  // commit message); elsewhere screenshot comparisons are left out, all other checks still run.
  ignoreSnapshots: !process.env.CI,
  use: {
    baseURL: "http://localhost:" + PORT + "/",
    trace: "retain-on-failure"
  },
  webServer: {
    command: "node tests/e2e/server.js",
    url: "http://localhost:" + PORT + "/index.html",
    reuseExistingServer: true,
    env: { PORT: String(PORT) }
  },
  // The iOS devices run WebKit, the closest stand-in for Safari. Tests that only make sense on some devices
  // go into their own spec files and are assigned here with testIgnore/testMatch (never test.skip).
  projects: [
    { name: "iphone", testIgnore: DESKTOP_ONLY, use: { ...devices["iPhone 13"] } },
    { name: "iphone-landscape", testIgnore: DESKTOP_ONLY, use: { ...devices["iPhone 13 landscape"] } },
    { name: "ipad-portrait", testIgnore: DESKTOP_ONLY, use: { ...devices["iPad (gen 7)"] } },
    { name: "ipad-landscape", testIgnore: DESKTOP_ONLY, use: { ...devices["iPad (gen 7) landscape"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } }
  ]
});
