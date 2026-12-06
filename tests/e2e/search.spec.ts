import { expect, test } from "@playwright/test";

// Place search runs on the device (spec 04): no third-party lookups, and it
// keeps working once the list is loaded, even offline.
test.describe("place search", () => {
  test.use({ timezoneId: "Asia/Dhaka" });

  test("finds and adds a city with no request beyond this site", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      // Vercel Analytics is same-origin (/_vercel); Kinde runs only on sign-in.
      if (url.origin !== origin && url.protocol.startsWith("http")) foreign.push(r.url());
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    await page.getByRole("searchbox", { name: "Search cities" }).fill("lodz");
    const row = page.getByRole("button", { name: /Łódź/ });
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByRole("dialog", { name: "Add Timezone" })).toBeHidden();
    await expect(page.getByRole("listitem", { name: "Łódź" })).toBeVisible();
    expect(foreign).toEqual([]);
  });

  test("works offline once the list has loaded", async ({ page, context }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    const search = page.getByRole("searchbox", { name: "Search cities" });
    await search.fill("tokyo");
    await expect(page.getByRole("button", { name: /Tokyo/ }).first()).toBeVisible();
    await context.setOffline(true);
    await search.fill("Europe/Berlin");
    await expect(page.getByRole("button", { name: /Berlin.*Europe\/Berlin/ })).toBeVisible();
    await context.setOffline(false);
  });

  test("the removed lookup endpoints are gone (negative)", async ({ request }) => {
    for (const path of ["/api/cities?q=tokyo", "/api/timezone?lat=1&lng=1", "/api/ip-timezone"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });
});
