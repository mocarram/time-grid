import { readFileSync } from "node:fs";

import { expect, type Page, test } from "@playwright/test";

// Spec 13. Monday 9 March 2026: the US changed clocks on the 8th, the UK and
// EU only on the 29th, so New York is an hour closer to Europe for 3 weeks.
const MONDAY = new Date("2026-03-09T10:00:00Z");

async function addCity(page: Page, query: string, name: RegExp) {
  await page.getByRole("button", { name: "Add timezone" }).click();
  await page.getByRole("searchbox", { name: "Search cities" }).fill(query);
  await page.getByRole("button", { name }).first().click();
}

test.describe("meeting planner", () => {
  test.use({
    timezoneId: "Europe/London",
    permissions: ["clipboard-read", "clipboard-write"],
  });

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(MONDAY);
    await page.goto("/");
    await expect(
      page.getByRole("region", { name: /London, reference/ })
    ).toBeVisible();
    await addCity(page, "new york", /^New York City/);
    await addCity(page, "berlin", /^Berlin/);
    await page.getByRole("button", { name: "Find a meeting time" }).click();
  });

  test("finds the shared hours, picks a time and warns about the coming clock change", async ({
    page,
  }) => {
    const dialog = page.getByRole("dialog", { name: "Find a meeting time" });
    await expect(
      dialog.getByText("Everyone is working 1:00 PM – 4:00 PM London time.")
    ).toBeVisible();
    await expect(
      dialog.getByText(/moves from 9:00 AM to 8:00 AM for New York City/)
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Use this time" }).first().click();
    await expect(dialog).toBeHidden();
    await expect(
      page.locator(".tg-tz-card--reference .tg-tz-card__time")
    ).toHaveText("1:00 PM");
  });

  test("saves a calendar event in UTC", async ({ page }) => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Add to calendar" }).first().click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.ics$/);
    const ics = readFileSync((await file.path())!, "utf8");
    expect(ics).toContain("DTSTART:20260309T130000Z");
    expect(ics).toContain("DTEND:20260309T140000Z");
  });

  test("a meeting link opens in the viewer's own time", async ({
    page,
    browser,
  }) => {
    await page
      .getByRole("button", { name: "Copy meeting link" })
      .first()
      .click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    const tokyo = await browser.newContext({ timezoneId: "Asia/Tokyo" });
    const viewer = await tokyo.newPage();
    await viewer.goto(link);
    await expect(
      viewer.getByText(
        /This shared time is 10:00 PM on Monday 9th March where you are \(Tokyo\)/
      )
    ).toBeVisible();
    await tokyo.close();
  });
});

test.describe("person and hours", () => {
  test.use({ timezoneId: "Europe/London" });

  test("a card can name its person and working hours", async ({ page }) => {
    await page.goto("/");
    await addCity(page, "tokyo", /^Tokyo/);
    await page
      .getByRole("button", { name: "Edit Tokyo: person and hours" })
      .click();
    await page.getByRole("textbox", { name: "Name (optional)" }).fill("Aiko");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("listitem", { name: "Tokyo" }).getByText("Aiko")
    ).toBeVisible();
  });

  test("a name with hidden characters is refused (negative)", async ({
    page,
  }) => {
    await page.goto("/");
    await addCity(page, "tokyo", /^Tokyo/);
    await page
      .getByRole("button", { name: "Edit Tokyo: person and hours" })
      .click();
    await page
      .getByRole("textbox", { name: "Name (optional)" })
      .fill("Bob‮evil");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/hidden characters/)).toBeVisible();
  });
});
