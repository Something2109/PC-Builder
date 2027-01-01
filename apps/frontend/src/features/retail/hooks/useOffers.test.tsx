import { MAX_OFFER_PARTS } from "@pc-builder/shared/retailer/Product";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { get: getMock } }));

import { useOffers } from "./useOffers";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useOffers", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does not request offers for an empty list", () => {
    const { result } = renderHook(() => useOffers([]), { wrapper: createWrapper() });

    expect(result.current).toEqual({ offers: {}, pending: false, failed: false });
    expect(getMock).not.toHaveBeenCalled();
  });

  it("deduplicates, sorts, batches at MAX_OFFER_PARTS, and merges responses", async () => {
    const ids = Array.from(
      { length: MAX_OFFER_PARTS + 2 },
      (_, i) => `id-${String(i).padStart(3, "0")}`
    );
    getMock
      .mockResolvedValueOnce({ data: { "id-000": [{ price: 100 }] } })
      .mockResolvedValueOnce({ data: { "id-101": [{ price: 200 }] } });

    const { result } = renderHook(() => useOffers([...ids.toReversed(), "id-000"]), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.pending).toBe(false));

    expect(getMock).toHaveBeenCalledTimes(2);
    expect(getMock.mock.calls[0][0]).toBe("/retail/offers");
    expect(getMock.mock.calls[0][1].params.parts.split(",")).toHaveLength(MAX_OFFER_PARTS);
    expect(getMock.mock.calls[0][1].params.parts.split(",")[0]).toBe("id-000");
    expect(getMock.mock.calls[1][1].params.parts.split(",")).toEqual(["id-100", "id-101"]);
    expect(result.current.offers).toEqual({
      "id-000": [{ price: 100 }],
      "id-101": [{ price: 200 }],
    });
    expect(result.current.failed).toBe(false);
  });

  it("reports failed when the request errors", async () => {
    getMock.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useOffers(["a"]), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.offers).toEqual({});
  });
});
