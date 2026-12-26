import { CPU, chooseCpu, expect, signIn, test } from "./fixtures";

test("a visitor signs in to save a build, and keeps its parts", async ({ page, account }) => {
  await chooseCpu(page);

  await page.getByRole("link", { name: "Sign in to save" }).click();
  await signIn(page, account);

  await expect(page).toHaveURL("/build");
  await expect(page.getByText(CPU.name)).toBeVisible();

  await page.getByLabel("Name", { exact: true }).fill("Kept build");
  await page.getByRole("button", { name: "Save build" }).click();
  await expect(page.getByText("Build saved.")).toBeVisible();

  await page.getByRole("link", { name: "My builds" }).click();
  await expect(page).toHaveURL("/build/saved");
  await expect(page.getByRole("heading", { name: "Kept build" })).toBeVisible();
});

test("a build is shared with a link, until it is private again", async ({
  page,
  browser,
  account,
}) => {
  page.on("dialog", (dialog) => dialog.accept());

  await chooseCpu(page);
  await page.getByRole("link", { name: "Sign in to save" }).click();
  await signIn(page, account);
  await page.getByLabel("Name", { exact: true }).fill("Shared build");
  await page.getByRole("button", { name: "Save build" }).click();
  await expect(page.getByText("Build saved.")).toBeVisible();

  await page.goto("/build/saved");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const link = await page.getByLabel("Sharing link").inputValue();

  // Someone else, without an account.
  const context = await browser.newContext();
  const errors: string[] = [];
  context.on("weberror", (error) => errors.push(String(error.error())));
  const visitor = await context.newPage();

  await visitor.goto(link);
  await expect(visitor.getByRole("heading", { name: "Shared build" })).toBeVisible();
  await visitor.getByRole("button", { name: "Open in the planner" }).click();
  await expect(visitor).toHaveURL("/build");
  await expect(visitor.getByText(CPU.name)).toBeVisible();

  await page.getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByLabel("Sharing link")).toBeHidden();
  expect((await visitor.goto(link))?.status()).toBe(404);

  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("You have no saved builds yet")).toBeVisible();

  expect(errors, "errors thrown to the visitor").toEqual([]);
  await context.close();
});
