import { expect, type Page, test } from "@playwright/test";

// Fixes from the December 2026 audit: each one checked the way a user meets it.
test.use({ timezoneId: "Asia/Dhaka" });

const addCity = async (page: Page, query: string, name: RegExp) => {
  await page.getByRole("button", { name: "Add timezone" }).click();
  await page.getByRole("searchbox", { name: "Search cities" }).fill(query);
  await page.getByRole("button", { name }).first().click();
};
const cities = (page: Page) =>
  page
    .getByRole("button", { name: /^Remove / })
    .evaluateAll(els =>
      els.map(e => e.getAttribute("aria-label")!.replace("Remove ", ""))
    );

test("search finds a city by its local name, and adds UTC (non-latin)", async ({
  page,
}) => {
  await page.goto("/");
  await addCity(page, "東京", /^Tokyo/);
  await addCity(page, "UTC", /^UTC/);
  await expect.poll(() => cities(page)).toEqual(["Tokyo", "UTC"]);
});

test("a full workspace says so in the Add dialog (limit)", async ({ page }) => {
  await page.goto("/");
  await addCity(page, "berlin", /^Berlin/);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("tg:state:v2")!);
    const ws = s.workspaces[0];
    while (ws.timezones.length < 50)
      ws.timezones.push({
        ...ws.timezones[0],
        id: crypto.randomUUID(),
        city: `City ${ws.timezones.length}`,
      });
    localStorage.setItem("tg:state:v2", JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole("button", { name: "Add timezone" }).click();
  const dialog = page.getByRole("dialog", { name: "Add Timezone" });
  await expect(dialog.getByText(/the most it can hold/)).toBeVisible();
  await dialog.getByRole("searchbox", { name: "Search cities" }).fill("lima");
  await expect(
    dialog.getByRole("button", { name: /^Lima/ }).first()
  ).toBeDisabled();
});

test("an edit in one tab shows in another instead of being overwritten (conflict)", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await addCity(page, "berlin", /^Berlin/);
  await addCity(page, "tokyo", /^Tokyo/);
  const other = await context.newPage();
  await other.goto("/");
  await page.getByRole("button", { name: "Remove Berlin" }).click();
  await expect.poll(() => cities(other)).toEqual(["Tokyo"]);
  // An edit in the second tab keeps the first tab's removal.
  await addCity(other, "lima", /^Lima/);
  await page.reload();
  await expect.poll(() => cities(page)).toEqual(["Tokyo", "Lima"]);
});

test("a first visit makes no sign-in check (negative)", async ({ page }) => {
  const checks: string[] = [];
  page.on(
    "request",
    r => r.url().includes("/api/auth/") && checks.push(r.url())
  );
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Sign In/ })).toBeVisible();
  expect(checks).toEqual([]);
});

test.describe("on a 320 px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("every card's city name stays readable (edge)", async ({ page }) => {
    await page.goto("/");
    await addCity(page, "new york", /^New York City/);
    const name = page.locator(".tg-tz-card__name", {
      hasText: "New York City",
    });
    await expect(name).toBeVisible();
    expect((await name.boundingBox())!.width).toBeGreaterThan(80);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(320);
  });
});

test("search engines and link previews get what they need", async ({
  page,
  request,
}) => {
  expect((await request.get("/robots.txt")).ok()).toBe(true);
  expect((await request.get("/sitemap.xml")).ok()).toBe(true);
  await page.goto("/");
  const image = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  expect(image).toBeTruthy();
  const res = await request.get(
    new URL(image!).pathname + new URL(image!).search
  );
  expect(res.headers()["content-type"]).toBe("image/png");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
});
