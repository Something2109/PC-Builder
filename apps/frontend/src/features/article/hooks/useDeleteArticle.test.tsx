import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { deleteMock, pushMock, refreshMock } = vi.hoisted(() => ({
  deleteMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { delete: deleteMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

import { useDeleteArticle } from "./useDeleteArticle";

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { invalidateSpy, ...renderHook(() => useDeleteArticle(), { wrapper }) };
}

describe("useDeleteArticle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("deletes the article, invalidates list, and navigates to /article", async () => {
    deleteMock.mockResolvedValue({ data: { success: true } });
    const { result, invalidateSpy } = setup();

    await act(async () => {
      await result.current.deleteArticle("a1");
    });

    expect(deleteMock).toHaveBeenCalledWith("/article/a1");
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["articles"] });
    expect(pushMock).toHaveBeenCalledWith("/article");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("alerts the server message, Error message, or fallback on failure", async () => {
    deleteMock.mockRejectedValueOnce(
      new AxiosError("Forbidden", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { message: "Not allowed" },
      } as AxiosResponse)
    );
    const first = setup();
    await act(async () => {
      await first.result.current.deleteArticle("a1").catch(() => {});
    });
    expect(window.alert).toHaveBeenLastCalledWith("Not allowed");

    deleteMock.mockRejectedValueOnce(new Error("Offline"));
    const second = setup();
    await act(async () => {
      await second.result.current.deleteArticle("a1").catch(() => {});
    });
    expect(window.alert).toHaveBeenLastCalledWith("Offline");

    deleteMock.mockRejectedValueOnce("unknown");
    const third = setup();
    await act(async () => {
      await third.result.current.deleteArticle("a1").catch(() => {});
    });
    expect(window.alert).toHaveBeenLastCalledWith("Failed to delete article.");
  });
});
