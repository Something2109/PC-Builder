import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MapperTest from "./MapperTest";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MapperTest />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  post.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MapperTest", () => {
  it("submits mapping input and displays the mapped output", async () => {
    post.mockResolvedValue({
      data: {
        success: true,
        mappedCount: 1,
        failedCount: 0,
        mapped: [{ index: 0, data: { name: "Z790 Board", brand: "Gigabyte" } }],
        failed: [],
      },
    });
    show();

    expect(screen.getByRole("heading", { name: "Specs Mapper Tester" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Crawler/ })).toHaveAttribute(
      "href",
      "/crawler"
    );
    expect(screen.getByText(/Ready\. Select a product type/)).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("e.g. Gigabyte"), "ASUS");
    await userEvent.click(screen.getByRole("button", { name: /Run Mapping Test/ }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        `/mapper/map/${Products.MAIN}`,
        expect.objectContaining({ Brand: "Gigabyte" }),
        { params: { fallbackBrand: "ASUS" } }
      )
    );
    expect(await screen.findByText("Z790 Board")).toBeInTheDocument();
    expect(screen.getByText("Index 0")).toBeInTheDocument();
  });

  it("displays an error when the mapping request fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValue(new Error("Mapper unreachable"));
    show();

    await userEvent.click(screen.getByRole("button", { name: /Run Mapping Test/ }));

    expect(await screen.findByText(/Mapper unreachable/)).toBeInTheDocument();
  });
});
