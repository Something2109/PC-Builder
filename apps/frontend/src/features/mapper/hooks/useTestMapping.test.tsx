import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));

import { useTestMapping } from "./useTestMapping";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useTestMapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("parses JSON, posts with optional fallbackBrand, and stores result and lastMappedJson", async () => {
    const response = { success: true, mappedCount: 1, failedCount: 0, mapped: [], failed: [] };
    postMock.mockResolvedValue({ data: response });
    const { result } = renderHook(() => useTestMapping(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.testMappingAsync({
        productType: Products.CPU,
        fallbackBrand: "AMD",
        jsonInput: '{"Cores":"6"}',
      });
    });

    expect(postMock).toHaveBeenCalledWith(
      "/mapper/map/cpu",
      { Cores: "6" },
      { params: { fallbackBrand: "AMD" } }
    );
    await waitFor(() => expect(result.current.result).toEqual(response));
    expect(result.current.lastMappedJson).toBe('{"Cores":"6"}');
    expect(result.current.error).toBeNull();

    act(() => result.current.reset());
    await waitFor(() => expect(result.current.result).toBeNull());
    expect(result.current.lastMappedJson).toBe("");
    expect(result.current.error).toBeNull();
  });

  it("omits fallbackBrand query param when empty", async () => {
    postMock.mockResolvedValue({
      data: { success: true, mappedCount: 0, failedCount: 0, mapped: [], failed: [] },
    });
    const { result } = renderHook(() => useTestMapping(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.testMappingAsync({
        productType: Products.RAM,
        fallbackBrand: "",
        jsonInput: "{}",
      });
    });

    expect(postMock).toHaveBeenCalledWith("/mapper/map/ram", {}, { params: undefined });
  });

  it("surfaces invalid JSON errors without calling the API", async () => {
    const { result } = renderHook(() => useTestMapping(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current
        .testMappingAsync({ productType: Products.CPU, fallbackBrand: "", jsonInput: "{bad" })
        .catch(() => {});
    });

    expect(postMock).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.error).toBeTruthy());
  });

  it("reports axios server messages and generic fallback messages", async () => {
    postMock.mockRejectedValueOnce(
      new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { message: "Invalid schema" },
      } as AxiosResponse)
    );
    const first = renderHook(() => useTestMapping(), { wrapper: createWrapper() });
    await act(async () => {
      await first.result.current
        .testMappingAsync({ productType: Products.CPU, fallbackBrand: "", jsonInput: "{}" })
        .catch(() => {});
    });
    await waitFor(() => expect(first.result.current.error).toBe("Invalid schema"));

    postMock.mockRejectedValueOnce("unknown");
    const second = renderHook(() => useTestMapping(), { wrapper: createWrapper() });
    await act(async () => {
      await second.result.current
        .testMappingAsync({ productType: Products.CPU, fallbackBrand: "", jsonInput: "{}" })
        .catch(() => {});
    });
    await waitFor(() =>
      expect(second.result.current.error).toBe("Mapping endpoint error. Check server logs.")
    );
  });
});
