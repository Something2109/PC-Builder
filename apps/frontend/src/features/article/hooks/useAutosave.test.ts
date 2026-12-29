import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAutosave } from "./useAutosave";

describe("useAutosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("keeps changed drafts on an interval and forgets when reverted to saved", () => {
    let text = "saved";
    const keep = vi.fn();
    const forget = vi.fn();

    renderHook(() =>
      useAutosave({
        enabled: true,
        snapshot: () => text,
        saved: "saved",
        keep,
        forget,
      })
    );

    vi.advanceTimersByTime(2000);
    expect(keep).not.toHaveBeenCalled();
    expect(forget).not.toHaveBeenCalled();

    text = "draft";
    vi.advanceTimersByTime(2000);
    expect(keep).toHaveBeenCalledTimes(1);

    // Same snapshot again: should not keep twice.
    vi.advanceTimersByTime(2000);
    expect(keep).toHaveBeenCalledTimes(1);

    text = "saved";
    vi.advanceTimersByTime(2000);
    expect(forget).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const keep = vi.fn();
    const forget = vi.fn();

    const { unmount } = renderHook(() =>
      useAutosave({
        enabled: false,
        snapshot: () => "draft",
        saved: "saved",
        keep,
        forget,
      })
    );

    vi.advanceTimersByTime(4000);
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("pagehide"));
    unmount();

    expect(keep).not.toHaveBeenCalled();
    expect(forget).not.toHaveBeenCalled();
  });

  it("saves on visibilitychange, pagehide, and unmount", () => {
    let text = "saved";
    const keep = vi.fn();
    const forget = vi.fn();

    const { unmount } = renderHook(() =>
      useAutosave({
        enabled: true,
        snapshot: () => text,
        saved: "saved",
        keep,
        forget,
      })
    );

    text = "v1";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(keep).toHaveBeenCalledTimes(1);

    text = "v2";
    window.dispatchEvent(new Event("pagehide"));
    expect(keep).toHaveBeenCalledTimes(2);

    text = "v3";
    unmount();
    expect(keep).toHaveBeenCalledTimes(3);
  });

  it("forgets and stops saving after calling the returned finish function", () => {
    let text = "draft";
    const keep = vi.fn();
    const forget = vi.fn();

    const { result, unmount } = renderHook(() =>
      useAutosave({
        enabled: true,
        snapshot: () => text,
        saved: "saved",
        keep,
        forget,
      })
    );

    act(() => result.current());
    expect(forget).toHaveBeenCalledTimes(1);

    text = "after-save";
    vi.advanceTimersByTime(4000);
    document.dispatchEvent(new Event("visibilitychange"));
    unmount();

    expect(keep).not.toHaveBeenCalled();
    expect(forget).toHaveBeenCalledTimes(1);
  });
});
