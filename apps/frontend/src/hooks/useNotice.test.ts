import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useNotice } from "./useNotice";

describe("useNotice", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("shows each message for its whole duration", () => {
    const { result } = renderHook(() => useNotice());

    act(() => result.current.notify("success", "first"));
    act(() => void vi.advanceTimersByTime(2000));
    act(() => result.current.notify("error", "second"));
    // The timer of the first message must not hide the second one
    act(() => void vi.advanceTimersByTime(4000));
    expect(result.current.notice).toEqual({ type: "error", message: "second" });

    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.notice).toBeNull();
  });
});
