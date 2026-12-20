import { test, expect } from "@playwright/test";

for (const path of ["./", "niceties/augur/"]) {
  test(`page loads without errors at /${path.replace("./", "")}`, async ({ page }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(path + "?seed=1&level=beginner");

    await expect(page).toHaveTitle("Augur");
    await expect(page.locator("#hand button")).toHaveCount(1);
    const size = page.viewportSize();
    const portrait = !!size && size.height > size.width && size.width < 700;
    await expect(page.locator(".rotate")).toBeVisible({ visible: portrait });
    expect(errors).toEqual([]);
  });
}
