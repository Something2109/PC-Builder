import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider, useBuildContext } from "./BuildContext";
import { ValidationProvider, useValidation } from "./Validation";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

const issues = [{ code: "PART_REQUIRED" }];
const cpu = { id: "cpu-1", part: Products.CPU } as Part.Summary;
const ram = { id: "ram-1", part: Products.RAM } as Part.Summary;

function renderValidation() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <BuildProvider>
        <ValidationProvider>{children}</ValidationProvider>
      </BuildProvider>
    </QueryClientProvider>
  );
  return renderHook(() => ({ ...useValidation(), build: useBuildContext() }), { wrapper });
}

function axiosError(response?: { status: number; data: unknown }) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(
    "Request failed",
    "ERR",
    config,
    {},
    response && { ...response, statusText: "", headers: {}, config }
  );
}

describe("ValidationProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    post.mockReset();
  });

  it("does not check an empty build", () => {
    const { result } = renderValidation();

    expect(result.current).toMatchObject({
      result: { issues: [] },
      validated: false,
      pending: false,
    });
    expect(post).not.toHaveBeenCalled();
  });

  it("checks the build each time its parts change", async () => {
    post.mockResolvedValue({ data: { issues } });
    const { result } = renderValidation();

    act(() => result.current.build.add(cpu));
    await waitFor(() => expect(result.current.validated).toBe(true));
    expect(post).toHaveBeenLastCalledWith("/build/validate", { [Products.CPU]: "cpu-1" });
    expect(result.current.result).toEqual({ issues });

    act(() => result.current.build.add(ram));
    // The previous result stays until the new one arrives.
    expect(result.current.validated).toBe(true);
    await waitFor(() =>
      expect(post).toHaveBeenLastCalledWith("/build/validate", {
        [Products.CPU]: "cpu-1",
        [Products.RAM]: ["ram-1"],
      })
    );
  });

  it("forgets the result when the build is cleared", async () => {
    post.mockResolvedValue({ data: { issues } });
    const { result } = renderValidation();
    act(() => result.current.build.add(cpu));
    await waitFor(() => expect(result.current.validated).toBe(true));

    act(() => result.current.build.clear());

    expect(result.current).toMatchObject({ result: { issues: [] }, validated: false });
  });

  it("shows the server message on failure and recovers when checked again", async () => {
    post.mockRejectedValueOnce(axiosError({ status: 400, data: { message: "Invalid build" } }));
    const { result } = renderValidation();
    act(() => result.current.build.add(cpu));
    await waitFor(() => expect(result.current.error).toBe("Invalid build"));

    post.mockResolvedValueOnce({ data: { issues } });
    act(() => result.current.revalidate());

    await waitFor(() => expect(result.current.error).toBeUndefined());
    expect(result.current.result).toEqual({ issues });
  });

  it("explains when the server cannot be reached", async () => {
    post.mockRejectedValue(axiosError());
    const { result } = renderValidation();
    act(() => result.current.build.add(cpu));

    await waitFor(() =>
      expect(result.current.error).toBe("Cannot reach the server. Please try again.")
    );
    expect(result.current.validated).toBe(false);
  });
});
