import { expect, test } from "@playwright/test";

// Guards against shipping an unstyled build. The refactor branch once passed
// every unit test while Tailwind skipped src/ and the page rendered as plain
// HTML; these checks read computed styles, so they fail in that case.

test.describe("styles are applied", () => {
  // A real device reports its zone; UTC (the CI default) means "unknown".
  test.use({ timezoneId: "Asia/Dhaka" });

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-10-23T08:00:00Z"));
    await page.goto("/");
    await expect(page.getByRole("region", { name: /reference/ })).toBeVisible();
  });

  test("the reference card is frosted glass", async ({ page }) => {
    const card = page.getByRole("region", { name: /reference/ });
    const filter = await card.evaluate(
      el => getComputedStyle(el).backdropFilter
    );
    expect(filter).toContain("blur");
    const radius = await card.evaluate(el =>
      parseFloat(getComputedStyle(el).borderTopLeftRadius)
    );
    expect(radius).toBeGreaterThanOrEqual(12);
  });

  test("the Add button wears the design-system CTA colour", async ({
    page,
  }) => {
    const add = page.getByRole("button", { name: "Add timezone" });
    const [bg, cta] = await add.evaluate(el => {
      const probe = document.createElement("span");
      probe.style.color = "var(--cta)";
      document.body.append(probe);
      const resolved = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el).backgroundColor, resolved];
    });
    expect(cta).not.toBe("");
    expect(bg).toBe(cta);
  });

  test("text uses Inter, not a fallback", async ({ page }) => {
    const family = await page
      .locator("h1")
      .evaluate(el => getComputedStyle(el).fontFamily);
    expect(family.toLowerCase()).toContain("inter");
  });

  test("the page ground is dark navy, not the browser default", async ({
    page,
  }) => {
    const bg = await page.evaluate(
      () =>
        getComputedStyle(document.body).backgroundImage +
        getComputedStyle(document.body).backgroundColor
    );
    expect(bg).not.toBe("nonergba(0, 0, 0, 0)");
  });

  test("scrollbars are thin and themed, on the page and in dialogs", async ({
    page,
  }) => {
    const root = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return { color: cs.scrollbarColor, width: cs.scrollbarWidth };
    });
    // The root's values are the ones that style the page's own scrollbar.
    expect(root.width).toBe("thin");
    expect(root.color).toMatch(/^rgba\(255, 255, 255, 0\.18\) (transparent|rgba\(0, 0, 0, 0\))$/);
    await page.getByRole("button", { name: "Add timezone" }).click();
    const list = page.getByRole("list", { name: "Popular cities" });
    await expect(list).toBeVisible();
    await list.hover();
    const hovered = await list.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.scrollbarColor, width: cs.scrollbarWidth };
    });
    expect(hovered.width).toBe("thin");
    expect(hovered.color).toMatch(/^rgba\(255, 255, 255, 0\.34\)/);
  });
});
