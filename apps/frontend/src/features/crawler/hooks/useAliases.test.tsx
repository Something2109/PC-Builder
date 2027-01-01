import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, putMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  default: { get: getMock, post: postMock, put: putMock, delete: deleteMock },
}));

import {
  useAliasList,
  useDeleteAlias,
  useLearnerLogs,
  useReviewLog,
  useSaveAlias,
} from "./useAliases";

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const notify = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, invalidateSpy, notify, wrapper };
}

describe("useAliases", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fetches alias list and learner logs with query params", async () => {
    getMock
      .mockResolvedValueOnce({ data: { list: [{ id: 1 }], total: 1 } })
      .mockResolvedValueOnce({ data: { list: [{ id: 2 }], total: 1 } });
    const { wrapper } = setup();

    const aliases = renderHook(
      () => useAliasList({ page: 1, limit: 20, product: "cpu", alias: "cores" }),
      { wrapper }
    );
    const logs = renderHook(() => useLearnerLogs({ page: 2, limit: 10, status: "pending" }), {
      wrapper,
    });

    await waitFor(() => expect(aliases.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(logs.result.current.isSuccess).toBe(true));

    expect(getMock).toHaveBeenCalledWith("/alias", {
      params: { page: 1, limit: 20, product: "cpu", alias: "cores" },
    });
    expect(getMock).toHaveBeenCalledWith("/alias/learner/logs", {
      params: { page: 2, limit: 10, status: "pending" },
    });
  });

  it("creates and updates aliases, refreshing aliases and notifying on success", async () => {
    postMock.mockResolvedValue({});
    putMock.mockResolvedValue({});
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useSaveAlias(notify), { wrapper });
    const value = { product: "cpu", info: "cpu_spec", attribute: "cores", alias: "core count" };

    await act(async () => {
      await result.current.mutateAsync(value as never);
      await result.current.mutateAsync({ id: 7, ...value } as never);
    });

    expect(postMock).toHaveBeenCalledWith("/alias", value);
    expect(putMock).toHaveBeenCalledWith("/alias/7", value);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["aliases"] });
    expect(notify).toHaveBeenCalledWith("success", "Alias saved successfully!");
  });

  it("notifies the server error message or fallback when an alias action fails", async () => {
    deleteMock.mockRejectedValueOnce(
      new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { message: "Alias in use" },
      } as AxiosResponse)
    );
    deleteMock.mockRejectedValueOnce(new Error("Offline"));

    const { wrapper, notify } = setup();
    const { result } = renderHook(() => useDeleteAlias(notify), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(3).catch(() => {});
      await result.current.mutateAsync(4).catch(() => {});
    });

    expect(notify).toHaveBeenNthCalledWith(1, "error", "Alias in use");
    expect(notify).toHaveBeenNthCalledWith(2, "error", "Failed to delete alias.");
  });

  it("reviews learner logs and invalidates both learnerLogs and aliases", async () => {
    postMock.mockResolvedValue({});
    const { wrapper, invalidateSpy, notify } = setup();
    const { result } = renderHook(() => useReviewLog(notify), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 12, verdict: "approve" });
    });

    expect(postMock).toHaveBeenCalledWith("/alias/learner/logs/12/approve");
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["learnerLogs"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["aliases"] });
    expect(notify).toHaveBeenCalledWith("success", "Learner log reviewed!");
  });
});
