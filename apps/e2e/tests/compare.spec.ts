import { CPU, expect, OTHER_CPU, test } from "./fixtures";

test("a visitor compares two parts, and shares the address", async ({ page, browser }) => {
  await page.goto("/part/cpu");
  await page.getByRole("checkbox", { name: `Compare ${CPU.name}` }).check();
  await expect(page.getByRole("button", { name: "Compare", exact: true })).toBeDisabled();

  // The choice is still there on the page of the other part.
  await page.goto(OTHER_CPU.path);
  await page.getByRole("button", { name: "Add to Compare" }).click();
  await page.getByRole("link", { name: "Compare", exact: true }).click();
  await expect(page).toHaveURL("/compare/cpu?parts=test-cpu-5600,test-cpu-7700");

  const row = (name: string) => page.getByRole("row", { name });
  await expect(row("Cheapest in stock")).toContainText("3.100.000 ₫");
  await expect(row("Cheapest in stock")).toContainText("No price");
  await expect(row("Total Cores")).toContainText("Differs");
  await expect(row("Family")).toContainText("No data");
  await expect(row("Socket")).not.toContainText("Differs");

  await page.getByRole("checkbox", { name: "Only show differences" }).check();
  await expect(row("Socket")).toHaveCount(0);
  await expect(row("Total Cores")).toBeVisible();

  // Someone else, on a phone: the table scrolls, not the page, and the names stay in sight.
  const context = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const visitor = await context.newPage();
  await visitor.goto(page.url());

  const name = visitor.getByRole("rowheader", { name: "Cheapest in stock" });
  const last = visitor.getByRole("columnheader", { name: OTHER_CPU.name });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(name).toBeInViewport({ ratio: 1 });
  const overflow = await visitor.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await context.close();
});

test("a comparison leaves out the parts of another kind", async ({ page }) => {
  await page.goto("/compare/cpu?parts=test-cpu-5600,test-ram-32");

  await expect(page.getByRole("status").getByText(/left out: test-ram-32$/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "One more part is needed" })).toBeVisible();

  await page.getByRole("link", { name: "Choose parts" }).click();
  await expect(page).toHaveURL("/part/cpu");
  await expect(page.getByRole("checkbox", { name: `Compare ${CPU.name}` })).toBeChecked();
});
