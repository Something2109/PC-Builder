import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  default: { get: getMock, post: postMock },
}));

import {
  CrawlerControlProvider,
  useCrawlerControl,
  useCrawlerScrapers,
  useCrawlerSessions,
  useCrawlerTraces,
  useCrawlSchedule,
} from "./useCrawlerControl";

function createQueryWrapper(withProvider = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      {withProvider ? <CrawlerControlProvider>{children}</CrawlerControlProvider> : children}
    </QueryClientProvider>
  );
  return { client, invalidateSpy, wrapper };
}

describe("useCrawlerControl", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("throws when used outside CrawlerControlProvider", () => {
    expect(() => renderHook(() => useCrawlerControl())).toThrow(
      "useCrawlerControl must be used within a CrawlerControlProvider"
    );
  });

  it("fetches scrapers, sessions, and schedule", async () => {
    getMock
      .mockResolvedValueOnce({ data: [{ name: "shop-a" }] })
      .mockResolvedValueOnce({ data: [{ id: "s1" }] })
      .mockResolvedValueOnce({ data: { enabled: true } });
    const { wrapper } = createQueryWrapper();

    const scrapers = renderHook(() => useCrawlerScrapers(), { wrapper });
    const sessions = renderHook(() => useCrawlerSessions(false), { wrapper });
    const schedule = renderHook(() => useCrawlSchedule(), { wrapper });

    await waitFor(() => expect(scrapers.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(sessions.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(schedule.result.current.isSuccess).toBe(true));

    expect(getMock).toHaveBeenCalledWith("/crawler/scrapers");
    expect(getMock).toHaveBeenCalledWith("/crawler/status");
    expect(getMock).toHaveBeenCalledWith("/crawler/schedule");
    expect(scrapers.result.current.data).toEqual([{ name: "shop-a" }]);
    expect(sessions.result.current.data).toEqual([{ id: "s1" }]);
    expect(schedule.result.current.data).toEqual({ enabled: true });
  });

  it("starts and stops crawls and invalidates crawlerSessions", async () => {
    postMock.mockResolvedValue({});
    const { wrapper, invalidateSpy } = createQueryWrapper(true);
    const { result } = renderHook(() => useCrawlerControl(), { wrapper });

    await act(async () => {
      await result.current.handleStartCrawl("shop-a", ["cpu", "ram"], true);
    });
    expect(postMock).toHaveBeenCalledWith("/crawler/start", {
      name: "shop-a",
      products: ["cpu", "ram"],
      skipKnown: true,
    });
    expect(result.current.actionInProgress).toBeNull();
    expect(result.current.error).toBeNull();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["crawlerSessions"] });

    await act(async () => {
      await result.current.handleStopCrawl("shop-a");
    });
    expect(postMock).toHaveBeenCalledWith("/crawler/stop", { name: "shop-a" });
    expect(result.current.actionInProgress).toBeNull();
  });

  it("sets server error message or fallback when start/stop fail", async () => {
    postMock
      .mockRejectedValueOnce({ response: { data: { message: "Already running" } } })
      .mockRejectedValueOnce(new Error("boom"));
    const { wrapper } = createQueryWrapper(true);
    const { result } = renderHook(() => useCrawlerControl(), { wrapper });

    await act(async () => {
      await result.current.handleStartCrawl("shop-a", ["cpu"], false);
    });
    expect(result.current.error).toBe("Already running");
    expect(result.current.actionInProgress).toBeNull();

    await act(async () => {
      await result.current.handleStopCrawl("shop-a");
    });
    expect(result.current.error).toBe("Failed to stop crawler.");
    expect(result.current.actionInProgress).toBeNull();
  });

  it("fetches traces only when sessionId or scraperName is provided", async () => {
    getMock.mockResolvedValue({
      data: { list: [], total: 0, page: 2, limit: 25, pages: 1 },
    });
    const { wrapper } = createQueryWrapper();

    const idle = renderHook(() => useCrawlerTraces(undefined, undefined), { wrapper });
    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(getMock).not.toHaveBeenCalled();

    const active = renderHook(() => useCrawlerTraces("sess-1", "shop-a", 2, 25, false), {
      wrapper,
    });
    await waitFor(() => expect(active.result.current.isSuccess).toBe(true));

    expect(getMock).toHaveBeenCalledWith("/crawler/traces", {
      params: { page: 2, limit: 25, sessionId: "sess-1", scraperName: "shop-a" },
    });
  });
});
