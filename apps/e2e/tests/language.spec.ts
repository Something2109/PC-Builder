import { expect, test } from "./fixtures";

test("a visitor changes the language, which stays on every page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Browse by Category" })).toBeVisible();

  // What is typed stays, as the page does not load again.
  const search = page.getByRole("main").getByRole("textbox");
  await search.fill("no such part");
  await page.getByRole("button", { name: "Tiếng Việt" }).click();
  await expect(page.getByRole("heading", { name: "Danh mục linh kiện", level: 2 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(search).toHaveValue("no such part");
  await expect(page).toHaveURL("/");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Danh mục linh kiện", level: 2 })).toBeVisible();

  await page.goto("/no-such-page/at-all");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the dark theme stays when the language changes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toContainClass("dark");

  await page.getByRole("button", { name: "Tiếng Việt" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator("html")).toContainClass("dark");
});

test.describe("with a Vietnamese browser", () => {
  test.use({ locale: "vi-VN" });

  test("the site is in Vietnamese at once", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.getByRole("heading", { name: "Danh mục linh kiện", level: 2 })).toBeVisible();
  });
});

test.describe("on a phone, in Vietnamese", () => {
  test.use({ locale: "vi-VN", viewport: { width: 360, height: 740 } });

  test("the language switch is in sight, and the page does not scroll sideways", async ({
    page,
  }) => {
    for (const path of ["/", "/build", "/part/cpu", "/search?q=amd", "/auth/login"]) {
      await page.goto(path);
      await expect(page.getByRole("button", { name: "English" })).toBeInViewport({ ratio: 1 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
