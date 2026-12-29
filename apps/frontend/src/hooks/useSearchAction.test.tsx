import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { ChangeEvent, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

import useSearchAction from "./useSearchAction";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const change = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>;

describe("useSearchAction", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("debounces input changes and fetches suggestions for the latest query", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ list: [{ id: "cpu-1", name: "Ryzen 5" }] }), { status: 200 })
    );
    const { result } = renderHook(() => useSearchAction(Products.CPU), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current[3](change("ry"));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    act(() => {
      result.current[3](change("ryzen"));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    // Flush TanStack Query's notifyManager setTimeout(0) after the fetch resolves.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/part?q=ryzen&limit=5&part=cpu");
    expect(result.current[1]).toEqual([{ id: "cpu-1", name: "Ryzen 5" }]);
  });

  it("returns an empty list when the response is not ok", async () => {
    fetchMock.mockResolvedValue(new Response("err", { status: 500 }));
    const { result } = renderHook(() => useSearchAction(), { wrapper: createWrapper() });

    act(() => result.current[3](change("ddr5")));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/part?q=ddr5&limit=5");
    expect(result.current[1]).toEqual([]);
  });

  it("clears suggestions shortly after blur and cancels pending search", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ list: [{ id: "p1", name: "Part 1" }] }), { status: 200 })
    );
    const { result } = renderHook(() => useSearchAction(), { wrapper: createWrapper() });

    act(() => result.current[3](change("gpu")));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current[1]).toHaveLength(1);

    act(() => result.current[4]());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(result.current[1]).toEqual([]);
  });

  it("navigates to /search with an encoded query on enter after 500ms", async () => {
    const { result } = renderHook(() => useSearchAction(), { wrapper: createWrapper() });
    const inputEl = document.createElement("input");
    inputEl.value = "ryzen 7 & x3d";
    const blurSpy = vi.spyOn(inputEl, "blur");
    result.current[0].current = inputEl;

    act(() => result.current[5]());
    expect(blurSpy).toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(pushMock).toHaveBeenCalledWith("/search?q=ryzen%207%20%26%20x3d");
  });

  it("does not navigate on enter when the input is empty", async () => {
    const { result } = renderHook(() => useSearchAction(), { wrapper: createWrapper() });
    const inputEl = document.createElement("input");
    inputEl.value = "";
    result.current[0].current = inputEl;

    act(() => result.current[5]());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(pushMock).not.toHaveBeenCalled();
  });
});
