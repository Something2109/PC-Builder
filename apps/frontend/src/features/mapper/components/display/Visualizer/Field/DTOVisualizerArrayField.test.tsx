import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DTOVisualizerArrayField } from "./DTOVisualizerArrayField";

describe("DTOVisualizerArrayField", () => {
  it("renders numbered items with their fields", () => {
    render(
      <DTOVisualizerArrayField
        fieldKey="slots"
        val={[{ type: "PCIe 5.0" }, { type: "PCIe 4.0" }]}
      />
    );

    expect(screen.getByText("Item #1")).toBeInTheDocument();
    expect(screen.getByText("PCIe 5.0")).toBeInTheDocument();
    expect(screen.getByText("Item #2")).toBeInTheDocument();
    expect(screen.getByText("PCIe 4.0")).toBeInTheDocument();
  });

  it("hides items without errors when onlyErrors is true", () => {
    render(
      <DTOVisualizerArrayField
        fieldKey="slots"
        val={[{ type: "PCIe 5.0" }, { type: "bad" }]}
        errors={{ "slots.1.type": "Unknown slot type" }}
        onlyErrors
      />
    );

    expect(screen.queryByText("Item #1")).not.toBeInTheDocument();
    expect(screen.getByText("Item #2")).toBeInTheDocument();
    expect(screen.getByText("Unknown slot type")).toBeInTheDocument();
  });
});
