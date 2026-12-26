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
