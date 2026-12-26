import { CPU, chooseCpu, expect, test } from "./fixtures";

test("the chosen parts are still there after a reload", async ({ page }) => {
  await chooseCpu(page);

  await page.reload();

  await expect(page.getByText(CPU.name)).toBeVisible();
});

test("a part opens over the planner, and on its own page", async ({ page }) => {
  await page.goto("/build/cpu");
  const close = page.getByRole("button", { name: "Close modal" });

  await page.getByRole("link", { name: CPU.name }).first().click();
  await expect(page).toHaveURL(CPU.path);
  await expect(close).toBeVisible();

  await close.click();
  await expect(page).toHaveURL("/build/cpu");
  await expect(close).toBeHidden();

  await page.goto(CPU.path);
  await expect(page.getByRole("main").getByText(CPU.name).first()).toBeVisible();
  await expect(close).toBeHidden();
});
