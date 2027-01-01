import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OfferRows from "./OfferRows";

describe("OfferRows", () => {
  it("renders part and shop links with formatted prices, details, and optional notes", () => {
    render(
      <OfferRows
        rows={[
          {
            id: "1",
            href: "/part/cpu/ryzen-7-7800x3d",
            name: "Ryzen 7 7800X3D",
            price: 9500000,
            link: "https://shop.example/cpu",
            title: "AMD Ryzen 7 7800X3D Box",
            details: "AM5 · 8 cores",
            note: "Cheapest today",
          },
          {
            id: "2",
            href: "/part/ram/ddr5-32gb",
            name: "DDR5 32GB Kit",
            price: 2400000,
            link: "https://shop.example/ram",
            title: "DDR5 32GB 6000",
            details: "DDR5 · 6000 MT/s",
          },
        ]}
      />
    );

    expect(screen.getByRole("link", { name: "Ryzen 7 7800X3D" })).toHaveAttribute(
      "href",
      "/part/cpu/ryzen-7-7800x3d"
    );
    const shopLink = screen.getByRole("link", { name: "9.500.000 ₫" });
    expect(shopLink).toHaveAttribute("href", "https://shop.example/cpu");
    expect(shopLink).toHaveAttribute("title", "AMD Ryzen 7 7800X3D Box");
    expect(shopLink).toHaveAttribute("target", "_blank");
    expect(shopLink).toHaveAttribute("rel", "noopener noreferrer nofollow");

    expect(screen.getByText("AM5 · 8 cores")).toBeInTheDocument();
    expect(screen.getByText("Cheapest today")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "DDR5 32GB Kit" })).toHaveAttribute(
      "href",
      "/part/ram/ddr5-32gb"
    );
    expect(screen.getByRole("link", { name: "2.400.000 ₫" })).toBeInTheDocument();
    expect(screen.getByText("DDR5 · 6000 MT/s")).toBeInTheDocument();
  });
});
