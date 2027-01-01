import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, pushMock, replaceMock, useSearchParamsMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  useSearchParamsMock: vi.fn<() => URLSearchParams>(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: useSearchParamsMock,
}));

import { BuildProvider, useBuildContext } from "./BuildContext";
import useProductSummary from "./ProductSummary";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <BuildProvider>{children}</BuildProvider>
      </QueryClientProvider>
    );
  };
}

describe("useProductSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useSearchParamsMock.mockReturnValue(new URLSearchParams("brand=AMD&page=2&limit=50"));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("posts the current build list with filtered query params and page", async () => {
    postMock.mockResolvedValue({ data: { list: [], total: 100 } });
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => ({ summary: useProductSummary(Products.MAIN), build: useBuildContext() }),
      { wrapper }
    );
    const cpu = { id: "cpu-1", part: Products.CPU, name: "CPU 1" } as unknown as Part.Summary;

    act(() => result.current.build.add(cpu));
    await waitFor(() =>
      expect(postMock).toHaveBeenLastCalledWith("/build/mainboard?brand=AMD&page=2", {
        [Products.CPU]: "cpu-1",
      })
    );

    expect(result.current.summary.page).toBe(2);
    expect(result.current.summary.includeBuild).toBe(true);
    expect(result.current.summary.params.toString()).toBe("brand=AMD");
    expect(result.current.summary.getHref(3)).toBe("/build/mainboard?brand=AMD&page=3");
  });

  it("omits the build list when show_all is present", async () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams("show_all=1&socket=AM5"));
    postMock.mockResolvedValue({ data: { list: [], total: 10 } });

    const { result } = renderHook(() => useProductSummary(Products.CPU), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.data).toEqual({ list: [], total: 10 }));
    expect(result.current.includeBuild).toBe(false);
    expect(postMock).toHaveBeenCalledWith("/build/cpu?socket=AM5&page=1", undefined);
    expect(result.current.getHref(2)).toBe("/build/cpu?socket=AM5&show_all=1&page=2");
  });

  it("navigates with trimmed params and toggles includeBuild", async () => {
    postMock.mockResolvedValue({ data: { list: [], total: 100 } });
    const { result } = renderHook(() => useProductSummary(Products.CPU), {
      wrapper: createWrapper(),
    });

    const form = new FormData();
    form.append("socket", "AM5");
    form.append("blank", "   ");

    act(() => result.current.setParams(form));
    expect(pushMock).toHaveBeenCalledWith("/build/cpu?socket=AM5");

    act(() => result.current.setIncludeBuild(false));
    expect(pushMock).toHaveBeenCalledWith("/build/cpu?brand=AMD&show_all=1");
  });

  it("replaces the URL with the last page when page is past the end", async () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams("page=3"));
    postMock.mockResolvedValue({ data: { list: [], total: 10 } });

    renderHook(() => useProductSummary(Products.CPU), { wrapper: createWrapper() });

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/build/cpu"));
  });

  it("returns null data when the request fails", async () => {
    postMock.mockRejectedValue(new Error("down"));

    const { result } = renderHook(() => useProductSummary(Products.CPU), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBeNull();
  });
});
