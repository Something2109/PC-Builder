import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CrawlerControlProvider } from "../../hooks/useCrawlerControl";
import CrawlerHeader from "./CrawlerHeader";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CrawlerControlProvider>
        <CrawlerHeader />
      </CrawlerControlProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue({ data: { next: null, shops: [], running: false } });
});

describe("CrawlerHeader", () => {
  it("shows the heading, shop products link, and schedule status", async () => {
    show();

    expect(screen.getByRole("heading", { name: "Crawler Control Center" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review the shop products" })).toHaveAttribute(
      "href",
      "/retail"
    );
    expect(await screen.findByText(/The daily crawl is off/)).toBeInTheDocument();
  });

  it("toggles live polling between active and paused", async () => {
    show();

    expect(screen.getByText("Live Polling")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));

    expect(screen.getByText("Polling Paused")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Resume" }));

    expect(screen.getByText("Live Polling")).toBeInTheDocument();
  });
});
