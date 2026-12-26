import { defineConfig, devices } from "@playwright/test";

const ci = !!process.env.CI;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  forbidOnly: ci,
  // A test that only passes the second time is reported as flaky, not hidden.
  retries: ci ? 1 : 0,
  // More would only wait for each other, on the login limit of nginx.
  workers: 1,
  reporter: ci ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${process.env.E2E_PORT || "3100"}`,
    // An installed browser, as "chrome" or "msedge", instead of the one of Playwright.
    channel: process.env.E2E_CHANNEL || undefined,
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
});
