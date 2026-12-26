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

test("a new password logs out the other devices, not this one", async ({
  page,
  context,
  browser,
  baseURL,
  account,
}) => {
  // Several logins, which nginx may hold back.
  test.slow();
  // The account is a new one, made by the fixture for this test only.
  const newPassword = randomUUID();
  const other = await browser.newContext({ baseURL });
  const otherPage = await other.newPage();
  await otherPage.goto("/auth/login");
  expect((await signIn(otherPage, account)).status()).toBe(200);

  await page.goto("/build/saved");
  await signIn(page, account);
  await expect(page).toHaveURL("/build/saved");
  await page.getByRole("button", { name: account.username }).click();
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(page).toHaveURL("/account");

  const changePassword = async (current: string) => {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirm new password").fill(newPassword);
    // nginx limits these tries together with the logins, see signIn.
    await expect(async () => {
      const answer = page.waitForResponse("**/api/account/password");
      await page.getByRole("button", { name: "Change password" }).click();
      expect((await answer).status()).not.toBe(429);
    }).toPass({ intervals: [5_000], timeout: 30_000 });
  };

  await changePassword(`${account.password}x`);
  await expect(page.getByText("The current password is wrong.")).toBeVisible();

  await changePassword(account.password);
  await expect(page.getByText("Your password is changed.")).toBeVisible();

  // The other device cannot renew its session, and this one can.
  expect((await other.request.post("/api/auth/refresh")).status()).toBe(401);
  expect((await context.request.post("/api/auth/refresh")).status()).toBe(200);
  await other.close();

  await logOut(page, account);
  await expect(page).toHaveURL(/\/auth\/login/);
  expect((await signIn(page, account)).status()).toBe(401);
  expect((await signIn(page, { ...account, password: newPassword })).status()).toBe(200);
});
