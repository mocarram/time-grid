import { expect, test } from "@playwright/test";

// Hardening (spec 14): headers on every response, and no CSP violations in use.
test.describe("security", () => {
  test("pages carry the security headers", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("the app runs without a single CSP violation", async ({ page }) => {
    const violations: string[] = [];
    page.on(
      "console",
      m =>
        /Content Security Policy/.test(m.text()) &&
        violations.push(m.text())
    );
    // Some blocks (an eval probe that the page catches) never reach the
    // console: the violation event still fires, so report it there too.
    await page.addInitScript(() =>
      document.addEventListener("securitypolicyviolation", e =>
        console.error(
          `Content Security Policy violation: ${e.violatedDirective} ${e.blockedURI} at ${e.sourceFile}:${e.lineNumber}`
        )
      )
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Add timezone" }).click();
    await page.getByRole("searchbox", { name: "Search cities" }).fill("tokyo");
    await page
      .getByRole("button", { name: /^Tokyo/ })
      .first()
      .click();
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Help" }).click();
    // The dialog loads on first use: close it once it is there.
    const help = page.getByRole("dialog", { name: "How TimeGrid works" });
    await expect(help).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(help).toBeHidden();
    await page.getByRole("button", { name: /change date/i }).click();
    await expect(page.getByRole("grid")).toBeVisible();
    expect(violations).toEqual([]);
  });

  test("the sync API refuses cross-site writes and anonymous reads (negative)", async ({
    request,
  }) => {
    const write = await request.post("/api/user-data", {
      headers: {
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      data: "{}",
      maxRedirects: 0,
    });
    expect([401, 403, 307]).toContain(write.status());
    const read = await request.get("/api/user-data/check", { maxRedirects: 0 });
    expect([401, 307]).toContain(read.status());
  });
});
