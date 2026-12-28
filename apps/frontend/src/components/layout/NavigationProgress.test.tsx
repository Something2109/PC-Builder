import { act, render, screen } from "@testing-library/react";
import { startTransition } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { messagesOf } from "@/i18n/messages";
import { onRouterTransitionStart } from "@/instrumentation-client";

import { NavigationProgress } from "./NavigationProgress";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Change the page as the router does: the hook runs in a transition, which ends with the page. */
async function navigate() {
  let arrive!: () => void;
  const page = new Promise<void>((resolve) => (arrive = resolve));
  await act(async () =>
    startTransition(async () => {
      onRouterTransitionStart();
      await page;
    })
  );
  return () => act(async () => arrive());
}

const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const bar = () => screen.queryByTestId("navigation-progress");

it("shows nothing until a page is asked for", async () => {
  render(<NavigationProgress />);
  await wait(1000);
  expect(bar()).toBeNull();
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it("shows a bar and tells it while the page is slow, until the page is there", async () => {
  render(<NavigationProgress />);
  const arrive = await navigate();
  await wait(200);
  expect(bar()).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Loading the page...");

  await arrive();
  expect(bar()).toBeNull();
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it("does not flash for a page which comes at once", async () => {
  render(<NavigationProgress />);
  const arrive = await navigate();
  await wait(100);
  expect(bar()).toBeNull();
  await arrive();
  await wait(1000);
  expect(bar()).toBeNull();
});

it("waits again for each page", async () => {
  render(<NavigationProgress />);
  const first = await navigate();
  await wait(200);
  await first();

  const second = await navigate();
  await wait(100);
  expect(bar()).toBeNull();
  await wait(100);
  expect(bar()).toBeInTheDocument();
  await second();
  expect(bar()).toBeNull();
});

it("speaks Vietnamese", async () => {
  render(
    <I18nProvider locale="vi" messages={messagesOf("vi")}>
      <NavigationProgress />
    </I18nProvider>
  );
  const arrive = await navigate();
  await wait(200);
  expect(screen.getByRole("status")).toHaveTextContent("Đang tải trang...");
  await arrive();
});
