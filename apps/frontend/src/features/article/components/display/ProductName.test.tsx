import { Product } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductName } from "./ProductName";

describe("ProductName", () => {
  it("renders the label for a known product code", () => {
    render(<ProductName code={Product.Name.CPU} />);
    expect(screen.getByText(Product.Label[Product.Name.CPU])).toBeInTheDocument();
  });

  it("renders unknown codes and inherited object keys as they are", () => {
    const { rerender } = render(<ProductName code="mystery_part" />);
    expect(screen.getByText("mystery_part")).toBeInTheDocument();

    rerender(<ProductName code="toString" />);
    expect(screen.getByText("toString")).toBeInTheDocument();
  });
});
