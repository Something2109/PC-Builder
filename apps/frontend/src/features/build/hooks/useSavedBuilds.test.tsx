import { SampleUse } from "@pc-builder/shared/build/saved";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, putMock, deleteMock, pushMock, useAuthMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn(),
  pushMock: vi.fn(),
  useAuthMock: vi.fn<() => { id: string } | null>(),
}));

vi.mock("@/lib/axios", () => ({
  default: { get: getMock, post: postMock, put: putMock, delete: deleteMock },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: useAuthMock,
}));

import { BuildProvider, useBuildContext } from "./BuildContext";
import {
  fetchSavedBuild,
  isNotFound,
  useActionError,
  useDeleteBuild,
  useOpenBuild,
  usePublishBuild,
  useSaveBuild,
  useSavedBuilds,
  useShareBuild,
} from "./useSavedBuilds";

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <BuildProvider>{children}</BuildProvider>
    </QueryClientProvider>
  );
  return { invalidateSpy, wrapper };
}

const axiosError = (status?: number, data?: unknown) =>
  new AxiosError(
    "fail",
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    status !== undefined ? ({ status, data } as AxiosResponse) : undefined
  );

describe("useSavedBuilds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useAuthMock.mockReturnValue({ id: "u1" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => vi.restoreAllMocks());

  it("checks 404 responses with isNotFound", () => {
    expect(isNotFound(axiosError(404))).toBe(true);
    expect(isNotFound(axiosError(500))).toBe(false);
    expect(isNotFound(new Error("nope"))).toBe(false);
  });

  it("maps action errors to readable messages", () => {
    const { result } = renderHook(() => useActionError());

    expect(result.current(new Error("x"), "Fallback")).toBe("Fallback");
    expect(result.current(axiosError(), "Fallback")).toMatch(/\S/);
    expect(result.current(axiosError(400, { message: "Bad name" }), "Fallback")).toBe("Bad name");
    expect(result.current(axiosError(400, { name: "Taken" }), "Fallback")).toBe("Taken");
    expect(result.current(axiosError(400, { message: 123 }), "Fallback")).toBe("Fallback");
  });

  it("only loads saved builds when a user is signed in", async () => {
    getMock.mockResolvedValue({ data: [{ id: "b1", name: "Gaming" }] });
    useAuthMock.mockReturnValueOnce(null);
    const { wrapper } = setup();

    const signedOut = renderHook(() => useSavedBuilds(), { wrapper });
    expect(signedOut.result.current.fetchStatus).toBe("idle");
    expect(getMock).not.toHaveBeenCalled();

    const signedIn = renderHook(() => useSavedBuilds(), { wrapper });
    await waitFor(() => expect(signedIn.result.current.isSuccess).toBe(true));
    expect(getMock).toHaveBeenCalledWith("/saved-build");
    expect(signedIn.result.current.data).toEqual([{ id: "b1", name: "Gaming" }]);
  });

  it("creates, updates, deletes, shares, and publishes builds while invalidating on settled", async () => {
    postMock.mockResolvedValue({ data: { id: "b1" } });
    putMock.mockRejectedValueOnce(new Error("deleted elsewhere"));
    deleteMock.mockResolvedValue({ data: { success: true } });
    const { wrapper, invalidateSpy } = setup();

    const save = renderHook(() => useSaveBuild(), { wrapper });
    const del = renderHook(() => useDeleteBuild(), { wrapper });
    const share = renderHook(() => useShareBuild(), { wrapper });
    const pub = renderHook(() => usePublishBuild(), { wrapper });

    await act(async () => {
      await save.result.current.mutateAsync({ name: "New", parts: {} });
      await save.result.current.mutateAsync({ id: "b1", name: "Edit" }).catch(() => {});
      await del.result.current.mutateAsync("b1");
      await share.result.current.mutateAsync({ id: "b1", shared: true });
      await share.result.current.mutateAsync({ id: "b1", shared: false });
      await pub.result.current.mutateAsync({ id: "b1", use: SampleUse.GAMING });
      await pub.result.current.mutateAsync({ id: "b1", use: null });
    });

    expect(postMock).toHaveBeenCalledWith("/saved-build", { name: "New", parts: {} });
    expect(putMock).toHaveBeenCalledWith("/saved-build/b1", { name: "Edit" });
    expect(deleteMock).toHaveBeenCalledWith("/saved-build/b1");
    expect(postMock).toHaveBeenCalledWith("/saved-build/b1/share");
    expect(deleteMock).toHaveBeenCalledWith("/saved-build/b1/share");
    expect(postMock).toHaveBeenCalledWith("/saved-build/b1/sample", { use: SampleUse.GAMING });
    expect(deleteMock).toHaveBeenCalledWith("/saved-build/b1/sample");
    expect(invalidateSpy).toHaveBeenCalledTimes(7);
  });

  it("opens a build immediately when empty and confirms when replacing or missing parts", () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => ({ open: useOpenBuild(), build: useBuildContext() }), {
      wrapper,
    });
    const cpu = { id: "cpu-1", part: Products.CPU, name: "CPU 1" } as unknown as Part.Summary;

    act(() => result.current.open({ details: { [Products.CPU]: cpu }, missing: 0 }, null));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(result.current.build.list).toEqual({ [Products.CPU]: "cpu-1" });
    expect(pushMock).toHaveBeenCalledWith("/build");

    vi.mocked(window.confirm).mockReturnValueOnce(false);
    act(() => result.current.open({ details: {}, missing: 1 }, { id: "s1", name: "Other" }));
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(result.current.build.list).toEqual({ [Products.CPU]: "cpu-1" });
  });

  it("fetches a saved build detail by id", async () => {
    getMock.mockResolvedValue({ data: { id: "b9", name: "Detail" } });

    await expect(fetchSavedBuild("b9")).resolves.toEqual({ id: "b9", name: "Detail" });
    expect(getMock).toHaveBeenCalledWith("/saved-build/b9");
  });
});
