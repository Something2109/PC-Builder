import { CPU, chooseCpu, expect, test } from "./fixtures";

const CHEAPEST = "3.100.000 ₫";

test("a visitor sees which shops sell a part, the cheapest in stock first", async ({ page }) => {
  await page.goto(CPU.path);

  const shops = page.getByRole("main").getByRole("link", { name: /^shop-/ });
  await expect(shops).toHaveText(["shop-two", "shop-one", "shop-three"]);
  await expect(shops.first()).toHaveAttribute("href", "https://two.example/cpu");
  await expect(page.getByText("Out of stock")).toHaveCount(1);
});

test("the planner shows the price of the parts and the total", async ({ page }) => {
  await chooseCpu(page);

  await expect(page.getByRole("link", { name: CHEAPEST })).toBeVisible();
  // The price of the part, and the total.
  await expect(page.getByText(CHEAPEST)).toHaveCount(2);
  // The price must not push the button out of the table.
  await expect(page.getByRole("button", { name: "Remove" })).toBeInViewport({ ratio: 1 });
});

test("a list is limited to a price, in stock", async ({ page }) => {
  await page.goto("/part/cpu");
  const part = page.getByRole("link", { name: CPU.name });
  await expect(page.getByRole("link", { name: CHEAPEST })).toBeInViewport({ ratio: 1 });

  // A shop out of stock is cheaper, which does not count.
  await page.getByRole("spinbutton", { name: "Highest price" }).fill("3000000");
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await expect(page).toHaveURL(/price_max=3000000/);
  await expect(part).toHaveCount(0);

  await page.getByRole("spinbutton", { name: "Highest price" }).fill("3200000");
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await expect(part.first()).toBeVisible();
});

test("the planner compares the total with the budget, also after a reload", async ({ page }) => {
  await chooseCpu(page);

  await page.getByLabel("Budget (₫)").fill("3000000");
  await expect(page.getByText("100.000 ₫ over the budget")).toBeVisible();

  await page.reload();
  await expect(page.getByText("100.000 ₫ over the budget")).toBeVisible();
});

test("a part shows how its price changed", async ({ page }) => {
  await page.goto(CPU.path);
  await expect(page.getByText("▼ Down 11.4%")).toBeVisible();
  await expect(page.getByText(`Lowest: ${CHEAPEST} on 2024-12-18`)).toBeVisible();

  const chart = page.getByRole("slider", { name: "Price history" });
  await chart.press("ArrowLeft");
  await expect(chart).toHaveAttribute("aria-valuetext", "2024-09-19: 3.500.000 ₫");

  await page.getByText("Show as a table").click();
  await expect(page.getByRole("row", { name: "2024-09-19 3.500.000 ₫" })).toBeVisible();
});
