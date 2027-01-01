import { ArticleUpdate } from "@pc-builder/shared/article";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { putMock, pushMock, refreshMock } = vi.hoisted(() => ({
  putMock: vi.fn(),
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { put: putMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

import { useUpdateArticle } from "./useUpdateArticle";

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { invalidateSpy, ...renderHook(() => useUpdateArticle(), { wrapper }) };
}

describe("useUpdateArticle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("updates the article, invalidates item and list queries, and navigates to the slug", async () => {
    putMock.mockResolvedValue({ data: { id: "a1", slug: "updated-slug" } });
    const { result, invalidateSpy } = setup();
    const payload = { title: "Updated" } as unknown as ArticleUpdate;

    await act(async () => {
      await result.current.updateArticle({ id: "a1", payload });
    });

    expect(putMock).toHaveBeenCalledWith("/article/a1", payload);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["article", "a1"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["articles"] });
    expect(pushMock).toHaveBeenCalledWith("/article/updated-slug");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("falls back to id when slug is absent", async () => {
    putMock.mockResolvedValue({ data: { id: "a1" } });
    const { result } = setup();

    await act(async () => {
      await result.current.updateArticle({ id: "a1", payload: {} as ArticleUpdate });
    });

    expect(pushMock).toHaveBeenCalledWith("/article/a1");
  });

  it("alerts the error message when saving fails", async () => {
    putMock.mockRejectedValue(
      new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { title: "Too short" },
      } as AxiosResponse)
    );
    const { result } = setup();

    await act(async () => {
      await result.current
        .updateArticle({ id: "a1", payload: {} as ArticleUpdate })
        .catch(() => {});
    });

    expect(window.alert).toHaveBeenCalledWith(
      "An error occurred while saving the article.\ntitle: Too short"
    );
    expect(pushMock).not.toHaveBeenCalled();
  });
});
