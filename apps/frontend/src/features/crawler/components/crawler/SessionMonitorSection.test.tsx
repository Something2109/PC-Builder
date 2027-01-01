import { CrawlState, CrawlerSession, Products, ScraperType } from "@pc-builder/shared/crawler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CrawlerControlProvider } from "../../hooks/useCrawlerControl";
import SessionMonitorSection from "./SessionMonitorSection";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CrawlerControlProvider>
        <SessionMonitorSection />
      </CrawlerControlProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("SessionMonitorSection", () => {
  it("loads and displays crawl sessions under the section heading", async () => {
    const session: CrawlerSession = {
      sessionId: "sess-1",
      name: "hacom",
      domain: "https://hacom.example",
      type: ScraperType.SELLERS,
      products: [Products.CPU],
      state: CrawlState.COMPLETED,
      progress: { init: 2, fetch: 2, extract: 2, parse: 2, success: 2, failed: 0 },
      errors: [],
      startTime: "2026-12-25T10:00:00.000Z",
    };
    get.mockResolvedValue({ data: [session] });

    show();

    expect(screen.getByRole("heading", { name: "Crawl Sessions Monitor" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "hacom" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/crawler/status");
  });
});
