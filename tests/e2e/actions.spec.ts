import { expect, test } from "@playwright/test";

// The floating buttons must be clickable everywhere they sit, including over
// the footer. A stacking-context change once let the footer cover them.
test.describe("floating actions", () => {
  test.use({ timezoneId: "Asia/Dhaka" });

  test("Add opens the dialog and its search loads", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    await expect(page.getByRole("dialog", { name: "Add Timezone" })).toBeVisible();
    // The dialog body is loaded on demand.
    await expect(page.getByRole("textbox", { name: "Search cities" })).toBeVisible();
  });

  test("Share is clickable", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await expect(page.getByRole("region")).toBeVisible();
    await page.getByRole("button", { name: "Share current view" }).click();
  });

  test("the date picker loads when opened", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /click to change/i }).click();
    await expect(page.getByRole("grid")).toBeVisible();
  });
});
