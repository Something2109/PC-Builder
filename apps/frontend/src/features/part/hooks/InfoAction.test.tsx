import Part, { Infos } from "@pc-builder/shared/part";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, refreshMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import { useInfoAction } from "./InfoAction";

describe("useInfoAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("adds info when defaultValue is null and strips /api prefix", async () => {
    const saved = { cores: 6 };
    postMock.mockResolvedValue({ data: { [Infos.CPU_SPEC]: saved } });
    const defaultValue = { [Infos.CPU_SPEC]: null } as unknown as Pick<Part.DTO, Infos>;

    const { result } = renderHook(() =>
      useInfoAction("/api/part/cpu/ryzen", Infos.CPU_SPEC, defaultValue)
    );

    await act(async () => {
      result.current[1](saved as never);
    });

    await waitFor(() => expect(result.current[0]).toEqual(saved));
    expect(window.confirm).toHaveBeenCalledWith("Are you sure you want to add CPU Specs info?");
    expect(postMock).toHaveBeenCalledWith("/part/cpu/ryzen", { [Infos.CPU_SPEC]: saved });
    expect(window.alert).toHaveBeenCalledWith("Successfully add CPU Specs info.");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("uses 'save' for updates and 'delete' when clearing existing info", async () => {
    const initial = { cores: 6 };
    postMock
      .mockResolvedValueOnce({ data: { [Infos.CPU_SPEC]: { cores: 8 } } })
      .mockResolvedValueOnce({ data: { [Infos.CPU_SPEC]: null } });
    const defaultValue = { [Infos.CPU_SPEC]: initial } as unknown as Pick<Part.DTO, Infos>;

    const { result } = renderHook(() =>
      useInfoAction("/part/cpu/ryzen", Infos.CPU_SPEC, defaultValue)
    );

    await act(async () => {
      result.current[1]({ cores: 8 } as never);
    });
    await waitFor(() => expect(result.current[0]).toEqual({ cores: 8 }));
    expect(window.confirm).toHaveBeenLastCalledWith(
      "Are you sure you want to save CPU Specs info?"
    );

    await act(async () => {
      result.current[1](null);
    });
    await waitFor(() => expect(result.current[0]).toBeNull());
    expect(window.confirm).toHaveBeenLastCalledWith(
      "Are you sure you want to delete CPU Specs info?"
    );
  });

  it("treats an empty array as a delete operation when previous info exists", async () => {
    postMock.mockResolvedValue({ data: { [Infos.CPU_CORES]: [] } });
    const defaultValue = { [Infos.CPU_CORES]: [{ cores: 4 }] } as unknown as Pick<Part.DTO, Infos>;

    const { result } = renderHook(() =>
      useInfoAction("/part/cpu/ryzen", Infos.CPU_CORES, defaultValue)
    );

    await act(async () => {
      result.current[1]([] as never);
    });

    await waitFor(() => expect(result.current[0]).toEqual([]));
    expect(window.confirm).toHaveBeenCalledWith(
      "Are you sure you want to delete CPU Core Spec info?"
    );
  });

  it("does nothing when confirmation is cancelled", async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    const defaultValue = { [Infos.CPU_SPEC]: null } as unknown as Pick<Part.DTO, Infos>;

    const { result } = renderHook(() =>
      useInfoAction("/part/cpu/ryzen", Infos.CPU_SPEC, defaultValue)
    );

    await act(async () => {
      result.current[1]({ cores: 6 } as never);
    });

    expect(postMock).not.toHaveBeenCalled();
  });

  it("stores error message and preserves previous value on failure", async () => {
    const initial = { cores: 6 };
    postMock
      .mockRejectedValueOnce(
        new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
          data: { message: "Invalid spec" },
        } as AxiosResponse)
      )
      .mockRejectedValueOnce(new AxiosError("Offline"));
    const defaultValue = { [Infos.CPU_SPEC]: initial } as unknown as Pick<Part.DTO, Infos>;

    const { result } = renderHook(() =>
      useInfoAction("/part/cpu/ryzen", Infos.CPU_SPEC, defaultValue)
    );

    await act(async () => {
      result.current[1]({ cores: 9 } as never);
    });
    await waitFor(() => expect(result.current[3]).toBe("Invalid spec"));
    expect(result.current[0]).toEqual(initial);

    await act(async () => {
      result.current[1]({ cores: 9 } as never);
    });
    await waitFor(() => expect(result.current[3]).toBe("Cannot connect to server."));
  });
});
