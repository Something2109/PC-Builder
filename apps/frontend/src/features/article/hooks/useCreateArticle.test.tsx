import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, pushMock, refreshMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

import { useCreateArticle } from "./useCreateArticle";

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { invalidateSpy, ...renderHook(() => useCreateArticle(), { wrapper }) };
}

describe("useCreateArticle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("posts the payload with optional query params, invalidates, and navigates to the slug", async () => {
    postMock.mockResolvedValue({ data: { id: "a1", slug: "my-guide" } });
    const { result, invalidateSpy } = setup();

    await act(async () => {
      await result.current.createArticle({
        payload: { title: "Guide" },
        queryParams: new URLSearchParams({ draft: "1" }),
      });
    });

    expect(postMock).toHaveBeenCalledWith("/article?draft=1", { title: "Guide" });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["articles"] });
    expect(pushMock).toHaveBeenCalledWith("/article/my-guide");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("falls back to id when slug is missing and skips empty query params", async () => {
    postMock.mockResolvedValue({ data: { id: "a2" } });
    const { result } = setup();

    await act(async () => {
      await result.current.createArticle({
        payload: { title: "Guide" },
        queryParams: new URLSearchParams(),
      });
    });

    expect(postMock).toHaveBeenCalledWith("/article", { title: "Guide" });
    expect(pushMock).toHaveBeenCalledWith("/article/a2");
  });

  it("alerts the formatted save error message on failure", async () => {
    postMock.mockRejectedValue(
      new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { message: "Title is required" },
      } as AxiosResponse)
    );
    const { result } = setup();

    await act(async () => {
      await result.current.createArticle({ payload: {} }).catch(() => {});
    });

    expect(window.alert).toHaveBeenCalledWith("Title is required");
    expect(pushMock).not.toHaveBeenCalled();
  });
});
