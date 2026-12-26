import { randomUUID } from "node:crypto";

import { expect, isSignedIn, logOut, signIn, test } from "./fixtures";

test("a protected page asks to sign in, then opens", async ({ page, account }) => {
  await page.goto("/build/saved");
  await expect(page).toHaveURL("/auth/login?redirect=%2Fbuild%2Fsaved");

  await signIn(page, account);

  await expect(page).toHaveURL("/build/saved");
  await expect(page.getByText("You have no saved builds yet")).toBeVisible();
});

test("a wrong password is refused", async ({ page, context, account }) => {
  await page.goto("/auth/login");
  const answer = await signIn(page, { ...account, password: `${account.password}x` });

  const { password: message } = await answer.json();
  await expect(page.getByText(message)).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/login/);
  expect(await isSignedIn(context)).toBe(false);
});

test("logging out on a protected page goes back to the sign in", async ({ page, account }) => {
  await page.goto("/build/saved");
  await signIn(page, account);
  await expect(page).toHaveURL("/build/saved");

  await logOut(page, account);

  await expect(page).toHaveURL(/\/auth\/login/);
  await expect(page.getByLabel("Username")).toBeVisible();

  await page.goto("/build/saved");
  await expect(page).toHaveURL(/\/auth\/login/);
});

test("a visitor creates an account, and comes back signed in", async ({ page, context }) => {
  const username = `e2e-${randomUUID().slice(0, 13)}`;
  const password = randomUUID();
  await page.goto("/build/saved");
  await page.getByRole("link", { name: "Create one" }).click();
  await expect(page).toHaveURL("/auth/signup?redirect=%2Fbuild%2Fsaved");

  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/build/saved");
  await expect(page.getByRole("button", { name: username })).toBeVisible();
  expect(await isSignedIn(context)).toBe(true);
});
