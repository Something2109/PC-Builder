import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DarkModeButton, ThemeBody } from "./Body";
import { SIDEBAR_STORAGE_KEY } from "./sidebarState";
import { THEME_STORAGE_KEY } from "./theme";

function mockMatchMedia(prefersDark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)" && prefersDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  delete document.documentElement.dataset.sidebar;
  mockMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ThemeBody", () => {
  it("renders children and overlay roots, and applies saved theme and sidebar state", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ThemeBody>
        <p>Page content</p>
      </ThemeBody>
    );

    expect(screen.getByText("Page content")).toBeInTheDocument();
    expect(document.getElementById("dropdown-root")).toBeInTheDocument();
    expect(document.getElementById("modal-root")).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.dataset.sidebar).toBe("collapsed");
    errorSpy.mockRestore();
  });

  it("falls back to system dark mode preference when nothing is saved", () => {
    mockMatchMedia(true);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ThemeBody>
        <p>Content</p>
      </ThemeBody>
    );

    expect(document.documentElement).toHaveClass("dark");
    errorSpy.mockRestore();
  });

  it("sets sidebar from window width when no choice is saved", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 900 });

    render(
      <ThemeBody>
        <p>Narrow</p>
      </ThemeBody>
    );

    expect(document.documentElement.dataset.sidebar).toBe("collapsed");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
    render(
      <ThemeBody>
        <p>Wide</p>
      </ThemeBody>
    );

    expect(document.documentElement.dataset.sidebar).toBe("expanded");
    errorSpy.mockRestore();
  });
});

describe("DarkModeButton", () => {
  it("toggles dark mode and persists the choice in localStorage", async () => {
    const user = userEvent.setup();
    render(<DarkModeButton />);

    const button = screen.getByRole("button", { name: "Toggle dark mode" });

    await user.click(button);
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await user.click(button);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});
