import { IMPORT_BATCH, MatchStatus, RetailImportItem } from "@pc-builder/shared/retailer/Product";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  default: { get: getMock, post: postMock },
}));

import { useRematch, useRetailDecision, useRetailImport, useRetailProducts } from "./useRetail";

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const notify = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { invalidateSpy, notify, wrapper };
}

const emptyCounts = {
  [MatchStatus.MATCHED]: 0,
  [MatchStatus.REVIEW]: 0,
  [MatchStatus.UNMATCHED]: 0,
  [MatchStatus.APPROVED]: 0,
  [MatchStatus.REJECTED]: 0,
};

describe("useRetail", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads retail products with limit 10", async () => {
    getMock.mockResolvedValue({ data: { list: [], total: 0 } });
    const { wrapper } = setup();

    const { result } = renderHook(
      () => useRetailProducts({ page: 2, status: MatchStatus.REVIEW, name: "ryzen" }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getMock).toHaveBeenCalledWith("/retail", {
      params: { page: 2, status: MatchStatus.REVIEW, name: "ryzen", limit: 10 },
    });
  });

  it("saves a decision and notifies success or error", async () => {
    postMock.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("fail"));
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useRetailDecision(notify), { wrapper });
    const decision = { link: "https://shop.example/p1", partId: "cpu-1" };

    await act(async () => {
      await result.current.mutateAsync(decision);
      await result.current.mutateAsync(decision).catch(() => {});
    });

    expect(postMock).toHaveBeenCalledWith("/retail/decision", decision);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["retail"] });
    expect(notify).toHaveBeenNthCalledWith(1, "success", "Answer saved.");
    expect(notify).toHaveBeenNthCalledWith(2, "error", "Failed to save the answer.");
  });

  it("imports items in batches of IMPORT_BATCH and sums counts per status", async () => {
    postMock
      .mockResolvedValueOnce({
        data: { ...emptyCounts, [MatchStatus.MATCHED]: 2, [MatchStatus.REVIEW]: 1 },
      })
      .mockResolvedValueOnce({
        data: { ...emptyCounts, [MatchStatus.MATCHED]: 3, [MatchStatus.UNMATCHED]: 4 },
      });
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useRetailImport(notify), { wrapper });
    const items = Array.from({ length: IMPORT_BATCH + 2 }, (_, i) => ({
      name: `Item ${i}`,
    })) as unknown as RetailImportItem[];

    let total: unknown;
    await act(async () => {
      total = await result.current.mutateAsync(items);
    });

    expect(postMock).toHaveBeenCalledTimes(2);
    expect(postMock.mock.calls[0][1].items).toHaveLength(IMPORT_BATCH);
    expect(postMock.mock.calls[1][1].items).toHaveLength(2);
    expect(total).toEqual({
      ...emptyCounts,
      [MatchStatus.MATCHED]: 5,
      [MatchStatus.REVIEW]: 1,
      [MatchStatus.UNMATCHED]: 4,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["retail"] });
  });

  it("notifies and still invalidates retail when an import batch fails", async () => {
    postMock
      .mockResolvedValueOnce({ data: emptyCounts })
      .mockRejectedValueOnce(new Error("timeout"));
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useRetailImport(notify), { wrapper });
    const items = Array.from({ length: IMPORT_BATCH + 1 }, () => ({})) as RetailImportItem[];

    await act(async () => {
      await result.current.mutateAsync(items).catch(() => {});
    });

    expect(notify).toHaveBeenCalledWith(
      "error",
      "The import stopped. Import the same file again to finish it."
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["retail"] });
  });

  it("rematches products and reports checked and changed counts", async () => {
    postMock
      .mockResolvedValueOnce({ data: { checked: 10, changed: 3 } })
      .mockRejectedValueOnce(new Error("boom"));
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useRematch(notify), { wrapper });

    await act(async () => {
      await result.current.mutateAsync();
      await result.current.mutateAsync().catch(() => {});
    });

    expect(postMock).toHaveBeenCalledWith("/retail/rematch");
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["retail"] });
    expect(notify).toHaveBeenNthCalledWith(1, "success", "Checked 10 products, 3 changed.");
    expect(notify).toHaveBeenNthCalledWith(2, "error", "Failed to match the products again.");
  });
});
