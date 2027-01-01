import { Products, ScraperInfo, ScraperType } from "@pc-builder/shared/crawler";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import InteractiveTools from "./InteractiveTools";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

const scrapers: ScraperInfo[] = [
  {
    name: "hacom",
    domain: "https://hacom.example",
    type: ScraperType.SELLERS,
    supportedProducts: [Products.CPU, Products.RAM],
  },
];

beforeEach(() => {
  post.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("InteractiveTools", () => {
  it("extracts a product on the Manual Extract tab and shows the result", async () => {
    post.mockResolvedValue({
      data: {
        success: true,
        count: 1,
        items: [{ name: "Ryzen 5 7600", price: 5000000, link: "https://hacom.example/cpu-1" }],
      },
    });
    render(<InteractiveTools scrapers={scrapers} />);

    const [scraperSelect, productSelect] = screen.getAllByRole("combobox");
    const submit = screen.getByRole("button", { name: "Extract & Save to DB" });
    expect(productSelect).toBeDisabled();
    expect(submit).toBeDisabled();

    await userEvent.selectOptions(scraperSelect, "hacom");
    expect(productSelect).toBeEnabled();
    await userEvent.selectOptions(productSelect, Products.CPU);
    await userEvent.type(
      screen.getByPlaceholderText("https://example.com/product/abc"),
      "https://hacom.example/cpu-1"
    );
    await userEvent.click(submit);

    await waitFor(() =>
      expect(post).toHaveBeenCalledExactlyOnceWith("/crawler/extract", {
        name: "hacom",
        product: Products.CPU,
        url: "https://hacom.example/cpu-1",
      })
    );
    expect(
      await screen.findByText(/Extracted Successfully \(1 items persisted\)/)
    ).toBeInTheDocument();
    expect(screen.getByText("Ryzen 5 7600")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "https://hacom.example/cpu-1" })).toHaveAttribute(
      "href",
      "https://hacom.example/cpu-1"
    );
  });

  it("shows server and fallback errors when manual extraction fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValueOnce({ response: { data: { message: "Blocked by shop" } } });
    render(<InteractiveTools scrapers={scrapers} />);

    const [scraperSelect, productSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(scraperSelect, "hacom");
    await userEvent.selectOptions(productSelect, Products.CPU);
    await userEvent.type(
      screen.getByPlaceholderText("https://example.com/product/abc"),
      "https://hacom.example/cpu-1"
    );
    await userEvent.click(screen.getByRole("button", { name: "Extract & Save to DB" }));
    expect(await screen.findByText("Blocked by shop")).toBeInTheDocument();

    post.mockRejectedValueOnce(new Error("down"));
    await userEvent.click(screen.getByRole("button", { name: "Extract & Save to DB" }));
    expect(
      await screen.findByText("Extraction failed. Check url or crawler logs.")
    ).toBeInTheDocument();
  });

  it("runs a first-page test, caps displayed items at 5, and handles empty results", async () => {
    const items = Array.from({ length: 7 }, (_, i) => ({
      name: `Item ${i + 1}`,
      price: (i + 1) * 1000,
      link: `https://hacom.example/${i + 1}`,
    }));
    post.mockResolvedValueOnce({ data: { success: true, count: 7, items } });

    render(<InteractiveTools scrapers={scrapers} />);
    await userEvent.click(screen.getByRole("button", { name: "Scraper Test" }));

    const [scraperSelect, productSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(scraperSelect, "hacom");
    await userEvent.selectOptions(productSelect, Products.RAM);
    await userEvent.click(screen.getByRole("button", { name: "Run First Page Test" }));

    expect(await screen.findByText(/Test Completed \(7 items found\)/)).toBeInTheDocument();
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(screen.getByText("Item 5")).toBeInTheDocument();
    expect(screen.queryByText("Item 6")).not.toBeInTheDocument();

    post.mockResolvedValueOnce({ data: { success: true, count: 0, items: [] } });
    await userEvent.click(screen.getByRole("button", { name: "Run First Page Test" }));
    expect(await screen.findByText("No products found on page 1.")).toBeInTheDocument();
  });
});
