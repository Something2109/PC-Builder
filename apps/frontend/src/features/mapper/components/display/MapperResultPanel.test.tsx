import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { MapperResult } from "../../types";
import MapperResultPanel from "./MapperResultPanel";

const resultWithBoth: MapperResult = {
  success: false,
  mappedCount: 1,
  failedCount: 1,
  mapped: [
    {
      index: 1,
      data: { name: "Board B", brand: "MSI" },
      mappings: {
        basic: [{ rawKey: "Model", attribute: "product_name", matchType: "alias", matchScore: 1 }],
        info: [],
      },
    },
  ],
  failed: [
    {
      index: 0,
      raw: { Model: "Bad Board" },
      parsed: { name: "Bad Board" },
      error: { brand: "Brand is required" },
    },
  ],
};

describe("MapperResultPanel", () => {
  it("shows loading, ready, and empty response states", () => {
    const { rerender } = render(<MapperResultPanel loading result={null} lastMappedJson="" />);
    expect(screen.getByText("Parsing specs & resolving aliases...")).toBeInTheDocument();

    rerender(<MapperResultPanel loading={false} result={null} lastMappedJson="" />);
    expect(screen.getByText(/Ready\. Select a product type/)).toBeInTheDocument();

    rerender(
      <MapperResultPanel
        loading={false}
        result={{ success: true, mappedCount: 0, failedCount: 0, mapped: [], failed: [] }}
        lastMappedJson=""
      />
    );
    expect(screen.getByText("No items returned in mapping response.")).toBeInTheDocument();
  });

  it("renders a successful item without the Error Visualizer tab and switches sub-tabs", async () => {
    render(
      <MapperResultPanel
        loading={false}
        result={{
          success: true,
          mappedCount: 1,
          failedCount: 0,
          mapped: resultWithBoth.mapped,
          failed: [],
        }}
        lastMappedJson={JSON.stringify([{ ignored: true }, { Model: "Board B" }])}
      />
    );

    expect(screen.getAllByText("SUCCESS").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole("button", { name: "Error Visualizer" })).not.toBeInTheDocument();
    expect(screen.getByText("Board B")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Raw JSON DTO" }));
    expect(screen.getByRole("textbox")).toHaveValue(
      JSON.stringify({ name: "Board B", brand: "MSI" }, null, 2)
    );

    await userEvent.click(screen.getByRole("button", { name: "Mapped Spec Table" }));
    expect(screen.getByText("Model")).toBeInTheDocument();
    expect(screen.getByText("name")).toBeInTheDocument();
  });

  it("sorts items by index and opens failed items on Error Visualizer", async () => {
    render(
      <MapperResultPanel
        loading={false}
        result={resultWithBoth}
        lastMappedJson={JSON.stringify({ Model: "Board B" })}
      />
    );

    expect(screen.getByText("VALIDATION ERRORS")).toBeInTheDocument();
    const indexBadges = screen.getAllByText(/^Index \d$/);
    expect(indexBadges.map((el) => el.textContent)).toEqual(["Index 0", "Index 1"]);

    // Current behaviour: Error Visualizer opens on Visual Errors, but DTOVisualizerVisual
    // omits basic fields with errors when they are missing from parsed data.
    expect(screen.getByRole("button", { name: "Visual Errors" })).toBeInTheDocument();
    expect(screen.queryByText("Brand is required")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Raw Error JSON" }));
    expect(screen.getByRole("textbox")).toHaveValue(
      JSON.stringify({ brand: "Brand is required" }, null, 2)
    );

    await userEvent.click(screen.getAllByRole("button", { name: "Mapped Spec Table" })[0]);
    expect(screen.getByText("Bad Board")).toBeInTheDocument();
  });
});
