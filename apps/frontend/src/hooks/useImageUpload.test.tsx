import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { uploadFileMock } = vi.hoisted(() => ({
  uploadFileMock: vi.fn<(file: File) => Promise<string>>(),
}));

vi.mock("@/features/article/components/utils", () => ({
  uploadFile: uploadFileMock,
}));

import { useImageUpload } from "./useImageUpload";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useImageUpload", () => {
  const file = new File(["img"], "photo.png", { type: "image/png" });

  beforeEach(() => uploadFileMock.mockReset());

  it("uploads a file and returns its url", async () => {
    uploadFileMock.mockResolvedValue("https://cdn.example/photo.png");
    const { result } = renderHook(() => useImageUpload(), { wrapper: createWrapper() });

    let url = "";
    await act(async () => {
      url = await result.current.upload(file);
    });

    expect(url).toBe("https://cdn.example/photo.png");
    expect(uploadFileMock).toHaveBeenCalledWith(file, expect.anything());
    expect(result.current.error).toBeNull();
  });

  it("reads the server message from an AxiosError", async () => {
    const axiosError = new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
      data: { message: "File too large" },
    } as AxiosResponse);
    uploadFileMock.mockImplementationOnce(() => Promise.reject(axiosError));
    const { result } = renderHook(() => useImageUpload(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.upload(file).catch(() => {});
    });

    await waitFor(() => expect(result.current.error).toBe("File too large"));
  });

  it("falls back to Error.message or a generic message", async () => {
    uploadFileMock.mockRejectedValueOnce(new Error("Network down"));
    const first = renderHook(() => useImageUpload(), { wrapper: createWrapper() });
    await act(async () => {
      await first.result.current.upload(file).catch(() => {});
    });
    await waitFor(() => expect(first.result.current.error).toBe("Network down"));

    uploadFileMock.mockRejectedValueOnce("weird failure");
    const second = renderHook(() => useImageUpload(), { wrapper: createWrapper() });
    await act(async () => {
      await second.result.current.upload(file).catch(() => {});
    });
    await waitFor(() => expect(second.result.current.error).toBe("Failed to upload image"));
  });
});
