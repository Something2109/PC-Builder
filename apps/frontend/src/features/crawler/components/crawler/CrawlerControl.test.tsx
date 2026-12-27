import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AxiosError } from "axios";
import { beforeEach, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import CrawlerControl from "./CrawlerControl";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const api = vi.mocked(axiosInstance);

beforeEach(() => vi.clearAllMocks());

it("says that the crawler is down, then shows the controls once it answers", async () => {
  api.get.mockRejectedValue(
    new AxiosError("500", undefined, undefined, undefined, {
      data: { message: "Crawler service unreachable: fetch failed" },
    } as never)
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CrawlerControl />
    </QueryClientProvider>
  );

  expect(await screen.findByText("The crawler cannot be reached")).toBeTruthy();
  expect(screen.getByText("Crawler service unreachable: fetch failed")).toBeTruthy();
  expect(screen.queryByText("No scrapers configured in the registry.")).toBeNull();

  api.get.mockResolvedValue({ data: [] });
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("No scrapers configured in the registry.")).toBeTruthy();
});

it("offers to skip the saved products of a brand, but not of a shop", async () => {
  const scraper = { domain: "https://x.example", supportedProducts: ["psu"] };
  const scrapers = [
    { ...scraper, name: "gskill", type: "parts" },
    { ...scraper, name: "hacom", type: "sellers" },
  ];
  api.get.mockImplementation(async (url) => ({
    data: url === "/crawler/scrapers" ? scrapers : [],
  }));
  api.post.mockResolvedValue({ data: {} });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CrawlerControl />
    </QueryClientProvider>
  );

  // Only one: the prices of a shop are always read again
  const skip = await screen.findByRole("checkbox", { name: "Skip the products already saved" });
  const [start] = screen.getAllByRole("button", { name: "Start Background Crawl" });

  await act(async () => void fireEvent.click(start));
  expect(api.post).toHaveBeenLastCalledWith("/crawler/start", {
    name: "gskill",
    products: ["psu"],
    skipKnown: false,
  });

  for (const link of screen.getAllByRole("link", { name: "https://x.example" })) {
    expect(link.getAttribute("href")).toBe("https://x.example");
  }

  fireEvent.click(skip);
  await act(async () => void fireEvent.click(start));
  expect(api.post).toHaveBeenLastCalledWith("/crawler/start", {
    name: "gskill",
    products: ["psu"],
    skipKnown: true,
  });
});

it("keeps the controls when the list fails to load again", async () => {
  const client = new QueryClient();
  api.get.mockResolvedValue({ data: [] });
  render(
    <QueryClientProvider client={client}>
      <CrawlerControl />
    </QueryClientProvider>
  );
  await screen.findByText("No scrapers configured in the registry.");

  api.get.mockRejectedValue(new Error("down"));
  await act(() => client.refetchQueries({ queryKey: ["crawlerScrapers"] }));

  expect(client.getQueryState(["crawlerScrapers"])?.status).toBe("error");
  expect(screen.queryByText("The crawler cannot be reached")).toBeNull();
  expect(screen.getByText("No scrapers configured in the registry.")).toBeTruthy();
});

it.each([
  [
    { next: null, shops: [], running: false },
    "The daily crawl is off. Set CRAWL_TIME to turn it on.",
  ],
  [
    { next: null, shops: [], running: false, error: "CRAWL_TIME is not a time" },
    "The daily crawl is off. CRAWL_TIME is not a time",
  ],
  [
    { next: "2026-12-26T20:30:00Z", shops: ["hacom", "gearvn"], running: false },
    "Next daily crawl: 27 Dec 2026, 03:30 in Vietnam (hacom, gearvn)",
  ],
])("tells when the shops are crawled: %j", async (schedule, text) => {
  api.get.mockImplementation(async (url) => ({
    data: url === "/crawler/schedule" ? schedule : [],
  }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CrawlerControl />
    </QueryClientProvider>
  );
  expect(await screen.findByText(text)).toBeTruthy();
});
