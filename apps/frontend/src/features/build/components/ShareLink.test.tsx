import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ShareLink } from "./ShareLink";

const writeText = vi.fn<() => Promise<void>>();

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ShareLink", () => {
  it("displays the readonly share address and selects it on focus", () => {
    render(<ShareLink shareId="abc123" />);

    const input = screen.getByLabelText("Sharing link") as HTMLInputElement;
    expect(input).toHaveValue(`${window.location.origin}/build/shared/abc123`);
    expect(input).toHaveAttribute("readonly");

    const select = vi.spyOn(input, "select");
    fireEvent.focus(input);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("copies the link, confirms it, and resets the label after 2 seconds", async () => {
    writeText.mockResolvedValue();
    render(<ShareLink shareId="abc123" />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    });

    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      `${window.location.origin}/build/shared/abc123`
    );
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  it("selects the link when the clipboard is unavailable", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<ShareLink shareId="abc123" />);

    const input = screen.getByLabelText("Sharing link") as HTMLInputElement;
    const select = vi.spyOn(input, "select");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    });

    expect(select).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });
});
