import {
  CrawlProcessLog,
  CrawlState,
  CrawlerSession,
  Products,
  ScraperType,
} from "@pc-builder/shared/crawler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SessionMonitor from "./SessionMonitor";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

const makeSession = (overrides: Partial<CrawlerSession> = {}): CrawlerSession => ({
  sessionId: "sess-1",
  name: "hacom",
  domain: "https://hacom.example",
  type: ScraperType.SELLERS,
  products: [Products.CPU],
  state: CrawlState.CRAWLING,
  progress: { init: 10, fetch: 8, extract: 6, parse: 5, success: 4, failed: 1 },
  errors: [],
  startTime: "2026-12-25T10:00:00.000Z",
  ...overrides,
});

function show(sessions: CrawlerSession[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SessionMonitor sessions={sessions} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("SessionMonitor", () => {
  it("shows an empty message when there are no sessions", () => {
    show([]);

    expect(
      screen.getByText("No crawling sessions recorded. Start a scraper to begin.")
    ).toBeInTheDocument();
  });

  it("renders session progress, targets, and status badges", () => {
    show([
      makeSession({ name: "s-crawl", state: CrawlState.CRAWLING }),
      makeSession({ name: "s-done", state: CrawlState.COMPLETED }),
      makeSession({ name: "s-stop", state: CrawlState.STOPPED }),
      makeSession({ name: "s-fail", state: CrawlState.FAILED }),
      makeSession({ name: "s-idle", state: CrawlState.IDLE }),
    ]);

    expect(screen.getByText("Crawling")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Stopped")).toBeInTheDocument();
    expect(
      within(screen.getByRole("heading", { name: "s-fail" }).parentElement!).getByText("Failed")
    ).toBeInTheDocument();
    expect(screen.getByText("Idle")).toBeInTheDocument();
    expect(screen.getAllByText("Progress: 50%")).toHaveLength(5);
    expect(screen.getAllByText("5 / 10 units processed")).toHaveLength(5);
  });

  it("toggles execution errors and indicates when only the latest errors are kept", async () => {
    show([
      makeSession({
        progress: { init: 10, fetch: 10, extract: 10, parse: 10, success: 5, failed: 5 },
        errors: [
          { name: "TimeoutError", message: "Request timed out", stack: "at fetchPage (line 10)" },
        ],
      }),
    ]);

    await userEvent.click(
      screen.getByRole("button", { name: "Show latest 1 of 5 Execution Errors" })
    );
    expect(screen.getByText("TimeoutError")).toBeInTheDocument();
    expect(screen.getByText("Request timed out")).toBeInTheDocument();
    expect(screen.getByText("at fetchPage (line 10)")).toBeInTheDocument();
  });

  it("uses singular and plural labels when all execution errors are present", () => {
    show([
      makeSession({
        name: "one-err",
        progress: { init: 2, fetch: 2, extract: 2, parse: 2, success: 1, failed: 1 },
        errors: [{ name: "Err", message: "one" }],
      }),
      makeSession({
        name: "two-err",
        progress: { init: 2, fetch: 2, extract: 2, parse: 2, success: 0, failed: 2 },
        errors: [
          { name: "Err", message: "one" },
          { name: "Err", message: "two" },
        ],
      }),
    ]);

    expect(screen.getByRole("button", { name: "Show 1 Execution Error" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show 2 Execution Errors" })).toBeInTheDocument();
  });

  it("loads and expands live activity logs for success and failure traces", async () => {
    const traces: Array<CrawlProcessLog & { id: number }> = [
      {
        id: 1,
        sessionId: "sess-1",
        scraperName: "hacom",
        product: Products.CPU,
        url: "https://hacom.example/ok",
        status: "SUCCESS",
        fetchStage: { statusCode: 200, responseTimeMs: 120 },
        extractStage: { success: true, itemsCount: 1 },
        parseStage: { success: true, parsedResult: { name: "Ryzen 5" } },
      },
      {
        id: 2,
        sessionId: "sess-1",
        scraperName: "hacom",
        product: Products.CPU,
        url: "https://hacom.example/bad",
        status: "FAILED",
        fetchStage: { statusCode: 500, responseTimeMs: 50, rawPayload: "<html>error</html>" },
        extractStage: { success: false, itemsCount: 0 },
        parseStage: { success: false },
        errorDetails: { stage: "fetch", message: "Bad status", stack: "at get (line 5)" },
      },
    ];
    get.mockResolvedValue({ data: { list: traces, total: 2, page: 1, limit: 50, pages: 1 } });

    show([makeSession()]);
    await userEvent.click(screen.getByRole("button", { name: "Show Live Activity Logs" }));

    expect(await screen.findByText("https://hacom.example/ok")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/crawler/traces", {
      params: { page: 1, limit: 50, sessionId: "sess-1" },
    });

    await userEvent.click(screen.getByText("https://hacom.example/ok"));
    expect(screen.getByText("Parsed Result Data")).toBeInTheDocument();
    expect(screen.getByText(/Ryzen 5/)).toBeInTheDocument();

    await userEvent.click(screen.getByText("https://hacom.example/bad"));
    expect(screen.getByText("Error (Stage: fetch)")).toBeInTheDocument();
    expect(screen.getByText("Bad status")).toBeInTheDocument();
    expect(screen.getByText("<html>error</html>")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Hide Live Activity Logs" }));
    expect(screen.queryByText("Crawl Activity Logs")).not.toBeInTheDocument();
  });
});
