import { Products } from "@pc-builder/shared/part";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { startTransition } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ValidationProvider, useValidation } from "./Validation";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

const list = { [Products.CPU]: "cpu-1" };
const issues = [{ code: "PART_REQUIRED" }];

function renderValidation() {
  return renderHook(() => useValidation(), { wrapper: ValidationProvider });
}

function validate(result: ReturnType<typeof renderValidation>["result"]) {
  act(() => startTransition(() => result.current.validate(list)));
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
    post.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("starts as not validated", () => {
    const { result } = renderValidation();

    expect(result.current).toMatchObject({
      result: { issues: [] },
      validated: false,
      pending: false,
    });
  });

  it("posts the build list and stores the result", async () => {
    post.mockResolvedValue({ data: { issues } });
    const { result } = renderValidation();

    validate(result);

    await waitFor(() => expect(result.current.validated).toBe(true));
    expect(post).toHaveBeenCalledWith("/build/validate", list);
    expect(result.current.result).toEqual({ issues });
    expect(result.current.error).toBeUndefined();
  });

  it("keeps the previous result and shows the server message on failure", async () => {
    post.mockResolvedValueOnce({ data: { issues } });
    const { result } = renderValidation();
    validate(result);
    await waitFor(() => expect(result.current.validated).toBe(true));

    post.mockRejectedValueOnce(axiosError({ status: 400, data: { message: "Invalid build" } }));
    validate(result);

    await waitFor(() => expect(result.current.error).toBe("Invalid build"));
    expect(result.current.result).toEqual({ issues });
    expect(result.current.validated).toBe(true);
  });

  it("explains when the server cannot be reached", async () => {
    post.mockRejectedValue(axiosError());
    const { result } = renderValidation();

    validate(result);

    await waitFor(() =>
      expect(result.current.error).toBe("Cannot reach the server. Please try again.")
    );
    expect(result.current.validated).toBe(false);
  });

  it("clears the error after a successful retry", async () => {
    post.mockRejectedValueOnce(new Error("boom"));
    const { result } = renderValidation();
    validate(result);
    await waitFor(() =>
      expect(result.current.error).toBe("Failed to validate the build. Please try again.")
    );

    post.mockResolvedValueOnce({ data: { issues: [] } });
    validate(result);

    await waitFor(() => expect(result.current.error).toBeUndefined());
    expect(result.current.validated).toBe(true);
  });
});
