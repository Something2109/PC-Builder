import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SearchBar } from "./SearchBar";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

function renderSearchBar(props: { q?: string; part?: Products } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SearchBar {...props} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  push.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SearchBar", () => {
  it("prefills the input with q", () => {
    renderSearchBar({ q: "RTX 4070" });
    expect(screen.getByPlaceholderText(/Search components/)).toHaveDisplayValue("RTX 4070");
  });

  it("fetches debounced suggestions, shows pending state, and renders result links", async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    renderSearchBar({ part: Products.CPU });
    const input = screen.getByPlaceholderText(/Search components/);

    fireEvent.change(input, { target: { value: "ryzen" } });
    expect(fetchMock).not.toHaveBeenCalled();

    // Advance past the 500ms debounce and let TanStack Query notify
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/part?q=ryzen&limit=5&part=cpu");
    expect(screen.getByText("Searching Database...")).toBeInTheDocument();

    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({
          list: [
            { id: "1", name: "Ryzen 7 7800X3D", part: "cpu", slug: "ryzen-7-7800x3d" },
            { id: "2", name: "Ryzen 5 7600", part: "cpu", slug: "ryzen-5-7600" },
          ],
        }),
      } as Response);
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByRole("link", { name: "Ryzen 7 7800X3D" })).toHaveAttribute(
      "href",
      "/part/cpu/ryzen-7-7800x3d"
    );
    expect(screen.getByRole("link", { name: "Ryzen 5 7600" })).toHaveAttribute(
      "href",
      "/part/cpu/ryzen-5-7600"
    );

    // Suggestions clear 200ms after blur
    fireEvent.blur(input);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.queryByRole("link", { name: "Ryzen 7 7800X3D" })).not.toBeInTheDocument();
  });

  it("shows no suggestions when the search request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      } as Response)
    );

    renderSearchBar();
    const input = screen.getByPlaceholderText(/Search components/);
    fireEvent.change(input, { target: { value: "broken" } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText("Searching Database...")).not.toBeInTheDocument();
  });

  it("navigates to the search page on Enter or clicking Search, and ignores empty input", async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/Search components/);
    const button = screen.getByRole("button", { name: "Search" });

    await act(async () => {
      fireEvent.click(button);
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(push).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "RTX 4090" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(push).toHaveBeenCalledWith("/search?q=RTX%204090");

    push.mockReset();
    fireEvent.change(input, { target: { value: "DDR5" } });
    fireEvent.click(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(push).toHaveBeenCalledWith("/search?q=DDR5");
  });
});
