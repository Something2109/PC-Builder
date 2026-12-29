import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoadingPanel from "./LoadingPanel";

afterEach(() => {
  vi.useRealTimers();
});

describe("LoadingPanel", () => {
  it("animates trailing dots and wraps back to zero every five ticks", () => {
    vi.useFakeTimers();
    render(<LoadingPanel text="Loading" />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(/^Loading$/);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(heading).toHaveTextContent(/^Loading\.$/);

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(heading).toHaveTextContent(/^Loading\.\.\.\.$/);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(heading).toHaveTextContent(/^Loading$/);
  });

  it("clears its interval on unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearInterval");

    const { unmount } = render(<LoadingPanel text="Wait" />);
    unmount();

    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
