import { readFileSync } from "node:fs";

import { expect, type Page, test } from "@playwright/test";

// Phase 4 features through the actions menu (spec 12).
const menu = async (page: Page, item: string) => {
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: item }).click();
};

test.describe("app features", () => {
  test.use({ timezoneId: "Asia/Dhaka" });

  test("a 24-hour clock shows times without AM or PM", async ({ page }) => {
    await page.goto("/");
    await menu(page, "Settings");
    await page.getByRole("radio", { name: "24-hour" }).click();
    await page.keyboard.press("Escape");
    await expect(page.locator(".tg-tz-card__time").first()).toHaveText(
      /^\d{2}:\d{2}$/
    );
  });

  test("the theme switches and is applied before paint after a reload", async ({
    page,
  }) => {
    await page.goto("/");
    await menu(page, "Light theme");
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      "daylight"
    );
    // The inline script sets it before any React code runs.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        (window as unknown as { themeAtDomReady: string }).themeAtDomReady =
          document.documentElement.dataset.theme ?? "";
      });
    });
    await page.reload();
    expect(
      await page.evaluate(
        () => (window as unknown as { themeAtDomReady: string }).themeAtDomReady
      )
    ).toBe("daylight");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      "#f1f5f9"
    );
  });

  test("removing a city can be undone", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    await page
      .getByRole("button", { name: /^Tokyo/ })
      .first()
      .click();
    await page.getByRole("button", { name: "Remove Tokyo" }).click();
    await expect(page.getByRole("listitem", { name: "Tokyo" })).toBeHidden();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("listitem", { name: "Tokyo" })).toBeVisible();
  });

  test("workspaces export to a file and import back", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    await page
      .getByRole("button", { name: /^London/ })
      .first()
      .click();
    const download = page.waitForEvent("download");
    await menu(page, "Export workspaces");
    const file = await download;
    expect(file.suggestedFilename()).toMatch(
      /^timegrid-workspaces-\d{4}-\d{2}-\d{2}\.json$/
    );
    const backup = JSON.parse(readFileSync((await file.path())!, "utf8"));
    expect(backup).toMatchObject({ app: "TimeGrid", kind: "workspaces", v: 1 });

    const chooser = page.waitForEvent("filechooser");
    await menu(page, "Import workspaces");
    await (
      await chooser
    ).setFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await expect(
      page.getByText("Imported 1 workspace", { exact: true })
    ).toBeVisible();
  });

  test("a file that is not a backup is refused (negative)", async ({
    page,
  }) => {
    await page.goto("/");
    const chooser = page.waitForEvent("filechooser");
    await menu(page, "Import workspaces");
    await (
      await chooser
    ).setFiles({
      name: "evil.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"__proto__":{"x":1}}'),
    });
    await expect(
      page.getByText("That isn't a TimeGrid backup", { exact: true })
    ).toBeVisible();
  });

  test("help explains the app", async ({ page }) => {
    await page.goto("/");
    await menu(page, "Help");
    await expect(
      page.getByRole("dialog", { name: "How TimeGrid works" })
    ).toBeVisible();
    await expect(page.getByText(/GeoNames/).last()).toBeVisible();
  });
});
