import { expect, test } from "./fixtures";

const BOARD = "Test Board B650";

test("a visitor goes from a brand to a part in stock", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Test.Brand" }).click();
  await expect(page).toHaveURL("/brand/test-brand");
  await expect(page.getByText("2 parts · 1 kind · 1 in stock")).toBeVisible();
  // The cheapest offer, without the old and the unsure ones.
  await expect(page.getByRole("link", { name: "4.100.000 ₫" })).toHaveAttribute(
    "href",
    "https://hacom.vn/test-board"
  );

  await page.getByRole("link", { name: "1 in stock", exact: true }).click();
  await expect(page).toHaveURL(/\/part\/mainboard\?brand=1&price_min=1/);
  await expect(page.getByRole("link", { name: BOARD }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Test Board X870" })).toHaveCount(0);
});

test("a series shows its parts, and the ones in stock", async ({ page }) => {
  await page.goto("/brand/test-brand");
  await page.getByRole("link", { name: /^Test Series/ }).click();
  await expect(page).toHaveURL("/brand/test-brand/series/test-series");

  const other = page.getByRole("link", { name: "Test Board X870" });
  await expect(other.first()).toBeVisible();
  await page.getByRole("link", { name: "In stock 1" }).click();
  await expect(page).toHaveURL(/stock=1/);
  await expect(page.getByRole("link", { name: BOARD }).first()).toBeVisible();
  await expect(other).toHaveCount(0);
});

test("a shop shows what it has in stock, and where it is the cheapest", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("link", { name: "Hacom", exact: true }).click();
  await expect(page).toHaveURL("/shop/hacom");

  await expect(page.getByText(/^1 part in stock/)).toBeVisible();
  await expect(page.getByText("Cheapest of 2 shops")).toBeVisible();
  await expect(page.getByRole("link", { name: "4.100.000 ₫" })).toBeVisible();

  await page.goto("/shop/gearvn");
  await expect(page.getByText("In stock at 2 shops")).toBeVisible();

  await page.goto("/shop/kccshop");
  await expect(page.getByText(/no recent price of KCCShop/)).toBeVisible();
});

test("the page of a part leads to its brand, its series and its shops", async ({ page }) => {
  await page.goto("/part/mainboard/test-board-b650");

  const link = (name: string) => page.getByRole("main").getByRole("link", { name, exact: true });
  await expect(link("Test.Brand")).toHaveAttribute("href", "/brand/test-brand");
  await expect(link("Test Series")).toHaveAttribute("href", "/brand/test-brand/series/test-series");
  await link("All parts at GearVN").click();
  await expect(page).toHaveURL("/shop/gearvn");
});

test("the search finds a brand, a series and a shop by their names", async ({ page }) => {
  for (const [search, href] of [
    ["testbrand", "/brand/test-brand"],
    ["test series", "/brand/test-brand/series/test-series"],
    ["hacom", "/shop/hacom"],
  ]) {
    await page.goto(`/search?q=${encodeURIComponent(search)}`);
    await expect(page.getByRole("main").locator(`a[href="${href}"]`)).toBeVisible();
  }
});

test("the search engines get the pages, but not an unknown address", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/brand/test-brand<");
  expect(sitemap).toContain("/shop/hacom<");
  // Without prices, and with too few parts.
  expect(sitemap).not.toContain("/shop/kccshop<");
  expect(sitemap).not.toContain("/series/test-series<");

  for (const path of ["/brand/nothing", "/brand/test-brand/series/nothing", "/shop/nothing"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});
