import {
  CrawlState,
  CrawlerSession,
  Products,
  ScraperInfo,
  ScraperType,
} from "@pc-builder/shared/crawler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CrawlerControlProvider } from "../../hooks/useCrawlerControl";
import ScrapersGrid from "./ScrapersGrid";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: axiosMock }));

const scrapers: ScraperInfo[] = [
  {
    name: "amd",
    domain: "https://amd.example",
    type: ScraperType.PARTS,
    supportedProducts: [Products.CPU],
  },
  {
    name: "hacom",
    domain: "https://hacom.example",
    type: ScraperType.SELLERS,
    supportedProducts: [Products.CPU],
  },
];

const sessions: CrawlerSession[] = [
  {
    name: "hacom",
    domain: "https://hacom.example",
    type: ScraperType.SELLERS,
    products: [Products.CPU],
    state: CrawlState.CRAWLING,
    progress: { init: 1, fetch: 0, extract: 0, parse: 0, success: 0, failed: 0 },
    errors: [],
    startTime: "2026-12-25T10:00:00.000Z",
  },
];

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CrawlerControlProvider>
        <ScrapersGrid />
      </CrawlerControlProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  axiosMock.get.mockReset();
  axiosMock.post.mockReset();
});

describe("ScrapersGrid", () => {
  it("shows loading and empty states", async () => {
    axiosMock.get.mockReturnValue(new Promise(() => {}));
    const { unmount } = show();
    expect(screen.getByText("Loading scraper configurations...")).toBeInTheDocument();
    unmount();

    axiosMock.get.mockImplementation(async (url: string) =>
      url === "/crawler/scrapers" ? { data: [] } : { data: [] }
    );
    show();
    expect(await screen.findByText("No scrapers configured in the registry.")).toBeInTheDocument();
  });

  it("renders scrapers with their sessions and starts or stops crawls", async () => {
    axiosMock.get.mockImplementation(async (url: string) =>
      url === "/crawler/scrapers" ? { data: scrapers } : { data: sessions }
    );
    axiosMock.post.mockResolvedValue({});
    show();

    expect(await screen.findByRole("heading", { name: "amd" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "hacom" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Start Background Crawl" }));
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/crawler/start", {
        name: "amd",
        products: [Products.CPU],
        skipKnown: false,
      })
    );

    await userEvent.click(await screen.findByRole("button", { name: "Stop Crawl" }));
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/crawler/stop", { name: "hacom" })
    );
  });
});
