import { expect, test } from "@playwright/test";

// Spec 11: installable and usable offline.
test.describe("installable app", () => {
  test("the manifest is linked, valid, and its icons load", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    expect(href).toBeTruthy();
    const manifest = await (await request.get(href!)).json();
    expect(manifest).toMatchObject({
      name: "TimeGrid",
      start_url: "/",
      display: "standalone",
      theme_color: "#0f172a",
    });
    expect(
      manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")
    ).toBe(true);
    for (const icon of manifest.icons) {
      const res = await request.get(icon.src);
      expect(res.status(), icon.src).toBe(200);
      expect(res.headers()["content-type"]).toBe("image/png");
    }
    expect((await request.get("/icons/apple-touch-icon.png")).status()).toBe(
      200
    );
  });

  test("the service worker never serves /api from cache (negative)", async ({
    request,
  }) => {
    const sw = await (await request.get("/sw.js")).text();
    expect(sw).toContain('url.pathname.startsWith("/api/")');
  });
});

test.describe("offline", () => {
  test.use({ timezoneId: "Asia/Dhaka" });

  test("reloads, searches and keeps time with the network off", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    // Wait until the worker controls the page and has cached the shell and places.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve =>
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            resolve,
            { once: true }
          )
        );
      }
    });
    // A returning user has opened Add before; the worker cached its code then.
    // (Unused code is also warmed up 10 s after load, too late for a test.)
    await page.getByRole("button", { name: "Add timezone" }).click();
    await expect(page.getByRole("searchbox", { name: "Search cities" })).toBeVisible();
    await page.keyboard.press("Escape");
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: /TimeGrid/ })).toBeVisible();
    await expect(page.getByRole("region", { name: /reference/ })).toBeVisible();
    await page.getByRole("button", { name: "Add timezone" }).click();
    await page
      .getByRole("searchbox", { name: "Search cities" })
      .fill("nairobi");
    await page
      .getByRole("button", { name: /Nairobi/ })
      .first()
      .click();
    await expect(page.getByRole("listitem", { name: "Nairobi" })).toBeVisible();
    await context.setOffline(false);
  });

  test("a crafted cache message caches nothing outside build files (negative)", async ({
    page,
  }) => {
    await page.goto("/");
    const cached = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      reg.active!.postMessage({
        type: "cache-assets",
        urls: [
          "https://evil.example/x.js",
          "/api/user-data",
          "/_next/static/../../api/user-data",
          "/sw.js",
        ],
      });
      await new Promise(r => setTimeout(r, 1500));
      const keys: string[] = [];
      for (const name of await caches.keys()) {
        for (const req of await (await caches.open(name)).keys())
          keys.push(new URL(req.url).href);
      }
      return keys;
    });
    expect(cached.filter(u => /evil|\/api\/|\/sw\.js/.test(u))).toEqual([]);
  });

  test("the Add shortcut opens the dialog", async ({ page }) => {
    await page.goto("/?action=add");
    await expect(
      page.getByRole("dialog", { name: "Add Timezone" })
    ).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
});
