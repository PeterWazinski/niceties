import { test, expect } from "@playwright/test";

test("manifest and icons can be loaded", async ({ page }) => {
  await page.goto("?seed=1&level=beginner");
  const result = await page.evaluate(async () => {
    const response = await fetch("manifest.webmanifest");
    const manifest = await response.json();
    const icons = await Promise.all(manifest.icons.map(async (icon) => (await fetch(icon.src)).headers.get("content-type")));
    return { type: response.headers.get("content-type"), icons };
  });
  expect(result.type).toContain("manifest");
  expect(result.icons).toEqual(["image/png", "image/png", "image/png"]);
});

test("the page also works without a service worker", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "serviceWorker", { value: undefined }));
  await page.goto("?seed=1&level=beginner");
  await expect(page.locator("#hand button")).toHaveCount(1);
});
