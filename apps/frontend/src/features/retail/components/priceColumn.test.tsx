import Part, { Products } from "@pc-builder/shared/part";
import { RetailOffer } from "@pc-builder/shared/retailer/Product";
import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OffersState } from "../hooks/useOffers";
import { PartPrice, usePriceColumn } from "./priceColumn";

const makeOffer = (price: number, retailer: string, availability = true): RetailOffer => ({
  price,
  retailer,
  availability,
  name: `Part from ${retailer}`,
  link: `https://${retailer}.example/item`,
  updatedAt: "2026-12-25T10:00:00.000Z",
});

describe("PartPrice", () => {
  it("links to the cheapest in-stock offer with the shop name in the title", () => {
    const state: OffersState = {
      offers: {
        a: [makeOffer(1000000, "gearvn", false), makeOffer(1500000, "hacom", true)],
      },
      pending: false,
      failed: false,
    };

    render(<PartPrice partId="a" state={state} />);

    const link = screen.getByRole("link", { name: "1.500.000 ₫" });
    expect(link).toHaveAttribute("href", "https://hacom.example/item");
    expect(link).toHaveAttribute("title", "Part from hacom (Hacom)");
  });

  it("keeps unknown retailer ids verbatim in the title", () => {
    const state: OffersState = {
      offers: { a: [makeOffer(900000, "unknownshop", true)] },
      pending: false,
      failed: false,
    };

    render(<PartPrice partId="a" state={state} />);
    expect(screen.getByRole("link", { name: "900.000 ₫" })).toHaveAttribute(
      "title",
      "Part from unknownshop (unknownshop)"
    );
  });

  it("shows loading, failed, and no-price states", () => {
    const { rerender } = render(
      <PartPrice partId="a" state={{ offers: {}, pending: true, failed: false }} />
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();

    rerender(<PartPrice partId="a" state={{ offers: {}, pending: false, failed: true }} />);
    expect(screen.getByText("Unknown price")).toBeInTheDocument();

    rerender(<PartPrice partId="a" state={{ offers: {}, pending: false, failed: false }} />);
    expect(screen.getByText("No price")).toBeInTheDocument();
  });
});

describe("usePriceColumn", () => {
  it("renders a Price header and formatted cell inside a table", () => {
    const part: Part.Summary = {
      id: "a",
      part: Products.CPU,
      name: "Test CPU",
      slug: "test-cpu",
      brand: "AMD",
      series: "Ryzen",
      image_url: "https://example.com/img.png",
    };

    function TableView() {
      const priceCol = usePriceColumn({
        offers: { a: [makeOffer(2500000, "hacom", true)] },
        pending: false,
        failed: false,
      });
      const table = useReactTable({
        data: [part],
        columns: [priceCol],
        getCoreRowModel: getCoreRowModel(),
      });
      return (
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    render(<TableView />);
    expect(screen.getByRole("columnheader", { name: "Price" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "2.500.000 ₫" })).toBeInTheDocument();
  });
});
