import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebounceFunction, useDebounceValue } from "./useDebounce";

describe("useDebounce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  describe("useDebounceValue", () => {
    it("starts with the initial value (no extra update after the delay)", () => {
      const { result } = renderHook(() => useDebounceValue("", 300));

      expect(result.current).toBe("");
    });

    it("only takes the last value once the delay has passed", () => {
      const { result, rerender } = renderHook(({ value }) => useDebounceValue(value, 300), {
        initialProps: { value: "a" },
      });

      rerender({ value: "ab" });
      act(() => vi.advanceTimersByTime(200));
      rerender({ value: "abc" });
      act(() => vi.advanceTimersByTime(200));

      expect(result.current).toBe("a");

      act(() => vi.advanceTimersByTime(100));

      expect(result.current).toBe("abc");
    });
  });

  describe("useDebounceFunction", () => {
    it("only calls the last function with its arguments", () => {
      const { result } = renderHook(() => useDebounceFunction(300));
      const first = vi.fn();
      const last = vi.fn();

      result.current(first, 1);
      result.current(last, 2);
      vi.advanceTimersByTime(300);

      expect(first).not.toHaveBeenCalled();
      expect(last).toHaveBeenCalledWith(2);
    });

    it("cancels the pending call on unmount", () => {
      const { result, unmount } = renderHook(() => useDebounceFunction(300));
      const func = vi.fn();

      result.current(func);
      unmount();
      vi.advanceTimersByTime(300);

      expect(func).not.toHaveBeenCalled();
    });
  });
});
