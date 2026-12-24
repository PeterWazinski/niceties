import { defineConfig, devices } from "@playwright/test";

const PORT = 4175;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  // A cold browser start on a busy machine can take several seconds; polling waits end early when ready.
  expect: { timeout: 15000 },
  fullyParallel: true,
  workers: 2,
  // No retries: a flaky test must be fixed, not rerun (implementation.md, working rules).
  retries: 0,
  // On GitHub Actions failures also become annotations of the run (readable without logging in).
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  // Screenshot baselines exist for Linux only and are made on GitHub Actions (.github/workflows/augur.yml);
  // elsewhere the screenshot comparisons are left out, all other checks of those tests still run.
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
  // The iPhone in portrait cannot be played yet (release 2); in landscape it has its own file (phone-landscape.spec.js,
  // PRD 5.2, F27); the iPad in portrait has its own file (portrait.spec.js) because
  // the layout differs from the other *.play.spec.js files. The card sheet has its screenshot baseline for one
  // browser only.
  // The iOS device descriptors run WebKit, the closest stand-in for Safari.
  projects: [
    { name: "iphone", testIgnore: /cards-visual|\.play\.|portrait|phone-landscape/, use: { ...devices["iPhone 13"] } },
    { name: "iphone-landscape", testIgnore: /visual|\.play\.|portrait/, use: { ...devices["iPhone 13 landscape"] } },
    { name: "ipad-portrait", testIgnore: /cards-visual|\.play\.|phone-landscape/, use: { ...devices["iPad (gen 7)"] } },
    { name: "ipad-landscape", testIgnore: /visual|portrait|phone-landscape/, use: { ...devices["iPad (gen 7) landscape"] } },
    { name: "desktop", testIgnore: /portrait|phone-landscape/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "desktop-fullhd", testIgnore: /cards-visual|portrait|phone-landscape/, use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } } }
  ]
});
