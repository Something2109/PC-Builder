import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DTOVisualizerSingleField } from "./DTOVisualizerSingleField";

describe("DTOVisualizerSingleField", () => {
  it("renders primitive values and a placeholder for undefined", () => {
    const { rerender } = render(<DTOVisualizerSingleField fieldKey="tdp" val={125} />);
    expect(screen.getByText("125")).toBeInTheDocument();

    rerender(<DTOVisualizerSingleField fieldKey="tdp" val={undefined} />);
    expect(screen.getByText("Field was not parsed/extracted from raw specs")).toBeInTheDocument();
  });

  it("renders object subfields, stringified nested objects, source badges, and errors", () => {
    render(
      <DTOVisualizerSingleField
        fieldKey="cpu_spec"
        val={{
          total_cores: 16,
          extra: { note: "unlocked" },
        }}
        mappings={{
          basic: [],
          info: [
            {
              rawKey: "Cores",
              info: "cpu_spec",
              attribute: "total_cores",
              matchType: "alias",
              matchScore: 1,
            },
          ],
        }}
        errors={{ "cpu_spec.total_cores": "Must be positive" }}
      />
    );

    expect(screen.getByText("total cores")).toBeInTheDocument();
    expect(screen.getByText('from: "Cores"')).toHaveAttribute(
      "title",
      'Mapped from: "Cores" (alias match)'
    );
    expect(screen.getByText("16")).toBeInTheDocument();
    expect(screen.getByText('{"note":"unlocked"}')).toBeInTheDocument();
    expect(screen.getByText("Must be positive")).toBeInTheDocument();
  });

  it("filters object subfields to only those with direct errors when onlyErrors is true", () => {
    render(
      <DTOVisualizerSingleField
        fieldKey="cpu_spec"
        val={{ socket: "AM5", tdp: 65 }}
        errors={{ "cpu_spec.tdp": "Too low" }}
        onlyErrors
      />
    );

    expect(screen.queryByText("AM5")).not.toBeInTheDocument();
    expect(screen.getByText("65")).toBeInTheDocument();
    expect(screen.getByText("Too low")).toBeInTheDocument();
  });
});
