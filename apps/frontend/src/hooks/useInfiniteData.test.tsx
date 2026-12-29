import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { get: getMock } }));

import { useInfiniteData } from "./useInfiniteData";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useInfiniteData", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requests page 1 with limit 20 and flattens list items", async () => {
    getMock.mockResolvedValue({ data: { list: [{ id: 1 }, { id: 2 }], total: 40 } });
    const params = new URLSearchParams({ q: "ryzen" });

    const { result } = renderHook(() => useInfiniteData<{ id: number }>("/part", params), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getMock).toHaveBeenCalledTimes(1);
    const [url, config] = getMock.mock.calls[0];
    expect(url).toBe("/part");
    expect(config.params.toString()).toBe("q=ryzen&page=1&limit=20");
    expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
    // Current getNextPageParam uses `lastPageParam >= lastPage.total`, so total > 1 stops paging.
    expect(result.current.hasNextPage).toBe(false);
  });

  it("currently reports hasNextPage=true when lastPageParam >= lastPage.total and appends pages", async () => {
    getMock
      .mockResolvedValueOnce({ data: { list: [{ id: 1 }], total: 1 } })
      .mockResolvedValueOnce({ data: { list: [{ id: 2 }], total: 5 } });

    const { result } = renderHook(
      () => useInfiniteData<{ id: number }>("/part", new URLSearchParams()),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]));
    expect(getMock.mock.calls[1][1].params.get("page")).toBe("2");
    expect(result.current.hasNextPage).toBe(false);
  });
});
