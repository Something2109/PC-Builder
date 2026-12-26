import { BrowserContext, Page, test as base, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

export type Account = { username: string; password: string };

type Fixtures = {
  /** Fails the test when a page throws, as a crash can leave a page that looks right. */
  noPageErrors: void;
  /** A new account, not signed in. */
  account: Account;
};

export const test = base.extend<Fixtures>({
  noPageErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on("weberror", (error) => errors.push(String(error.error())));

      await use();

      expect(errors, "errors thrown by the pages").toEqual([]);
    },
    { auto: true },
  ],

  account: async ({ playwright, baseURL }, use) => {
    const account = { username: `e2e-${randomUUID().slice(0, 13)}`, password: randomUUID() };

    const api = await playwright.request.newContext({ baseURL });
    // The limit of nginx again, see signIn.
    await expect(async () => {
      const response = await api.post("/api/auth/signup", { data: account });
      expect(response.status(), await response.text()).toBe(201);
    }).toPass({ intervals: [LOGIN_PAUSE], timeout: 30_000 });
    await api.dispose();

    await use(account);
  },
});

export { expect };

const TOO_MANY_REQUESTS = 429;
/** Long enough for nginx to accept two more logins. */
const LOGIN_PAUSE = 5_000;

/**
 * Fill the sign in form of the current page and send it.
 * @returns The answer of the backend.
 */
export async function signIn(page: Page, { username, password }: Account) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);

  for (;;) {
    const answer = page.waitForResponse("**/api/auth/login");
    await page.getByRole("main").getByRole("button", { name: "Log in" }).click();
    const response = await answer;
    if (response.status() !== TOO_MANY_REQUESTS) return response;

    // nginx limits the logins of an address, and every test comes from the same one.
    await page.waitForTimeout(LOGIN_PAUSE);
  }
}

export async function logOut(page: Page, { username }: Account) {
  await page.getByRole("button", { name: username }).click();
  await page.getByRole("button", { name: "Log Out" }).click();
}

/** Choose the CPU of the tests in the planner. */
export async function chooseCpu(page: Page) {
  await page.goto("/build/cpu");
  await page
    .getByRole("row")
    .filter({ hasText: CPU.name })
    .getByRole("button", { name: "Select", exact: true })
    .click();
  await expect(page).toHaveURL("/build");
  await expect(page.getByText(CPU.name)).toBeVisible();
}

export const CPU = { name: "Test CPU 5600", path: "/part/cpu/test-cpu-5600" };

/** Of the same socket, with more cores. No shop sells it. */
export const OTHER_CPU = { name: "Test CPU 7700", path: "/part/cpu/test-cpu-7700" };

/** Whether the browser has the cookie that keeps it signed in. */
export async function isSignedIn(context: BrowserContext) {
  return (await context.cookies()).some(({ name }) => name === "refresh");
}
