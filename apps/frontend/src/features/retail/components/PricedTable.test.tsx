import Part, { Products } from "@pc-builder/shared/part";
import { RetailOffer } from "@pc-builder/shared/retailer/Product";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PricedTable from "./PricedTable";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

const cpu: Part.Summary = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 5 7600",
  slug: "ryzen-5-7600",
  brand: "AMD",
  series: "Ryzen 5",
  image_url: "https://example.com/cpu.png",
};

const offer: RetailOffer = {
  price: 4990000,
  retailer: "hacom",
  availability: true,
  name: "AMD Ryzen 5 7600 Box",
  link: "https://hacom.vn/ryzen-5-7600",
  updatedAt: "2026-12-25T10:00:00.000Z",
};

function renderTable(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  get.mockReset();
});

describe("PricedTable", () => {
  it("loads offers for the displayed parts and adds the Price column", async () => {
    get.mockResolvedValue({ data: { "cpu-1": [offer] } });

    renderTable(<PricedTable part={Products.CPU} data={[cpu]} />);

    expect(screen.getByRole("columnheader", { name: "Price" })).toBeInTheDocument();
    expect(screen.getByText("Loading...")).toBeInTheDocument();

    const priceLink = await screen.findByRole("link", { name: "4.990.000 ₫" });
    expect(priceLink).toHaveAttribute("href", "https://hacom.vn/ryzen-5-7600");
    expect(priceLink).toHaveAttribute("title", "AMD Ryzen 5 7600 Box (Hacom)");
    expect(get).toHaveBeenCalledWith("/retail/offers", { params: { parts: "cpu-1" } });
  });

  it("keeps the Price column when custom columns are applied", async () => {
    get.mockResolvedValue({ data: {} });

    renderTable(
      <PricedTable
        part={Products.CPU}
        data={[cpu]}
        columns={(cols) => cols.filter((c) => c.id === "name")}
      />
    );

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Price" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Brand" })).not.toBeInTheDocument();
    expect(await screen.findByText("No price")).toBeInTheDocument();
  });
});
