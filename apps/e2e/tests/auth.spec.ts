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
