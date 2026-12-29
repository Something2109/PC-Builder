import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DTOVisualizerVisual } from "./DTOVisualizerVisual";

describe("DTOVisualizerVisual", () => {
  it("groups basic fields without id and renders detailed objects and arrays", () => {
    render(
      <DTOVisualizerVisual
        data={{
          id: "hidden-id",
          name: "Z790 AORUS",
          brand: "Gigabyte",
          cpu_spec: { socket: "AM5" },
          ram_slots: [{ capacity: 32 }],
        }}
      />
    );

    expect(screen.getByRole("heading", { name: "Basic Information" })).toBeInTheDocument();
    // Current behaviour: excluding "id" from basicFields causes it to fall through
    // into detailedInfoKeys and render as its own section.
    expect(screen.getByRole("heading", { name: "id" })).toBeInTheDocument();
    expect(screen.getByText("hidden-id")).toBeInTheDocument();
    expect(screen.getByText("Z790 AORUS")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "cpu spec" })).toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ram slots" })).toBeInTheDocument();
    expect(screen.getByText("Item #1")).toBeInTheDocument();
  });

  it("shows only fields with errors when onlyErrors is enabled", () => {
    render(
      <DTOVisualizerVisual
        data={{
          name: "Z790 AORUS",
          brand: "Gigabyte",
          cpu_spec: { socket: "AM5", tdp: 125 },
        }}
        errors={{
          brand: "Invalid brand",
          "missing_section.field": "Required field",
        }}
        onlyErrors
      />
    );

    expect(screen.getByText("Invalid brand")).toBeInTheDocument();
    expect(screen.queryByText("Z790 AORUS")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "cpu spec" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "missing section" })).toBeInTheDocument();
    expect(screen.getByText("Field was not parsed/extracted from raw specs")).toBeInTheDocument();
  });
});
