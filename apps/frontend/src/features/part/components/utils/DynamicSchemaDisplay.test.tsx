import { createSuffix } from "@pc-builder/shared/utils";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { DynamicSchemaDisplay } from "./DynamicSchemaDisplay";

const schema = z.object({
  socket: z.string(),
  tdp: createSuffix("W"),
  notes: z.string().nullable().optional(),
  empty_text: z.string().optional(),
});

describe("DynamicSchemaDisplay", () => {
  it("shows an empty message when defaultValue is missing or an empty array", () => {
    const { rerender } = render(
      <DynamicSchemaDisplay schema={schema} labels={{}} defaultValue={null} />
    );
    expect(screen.getByText("No specifications provided.")).toBeInTheDocument();

    rerender(<DynamicSchemaDisplay schema={z.array(z.string())} labels={{}} defaultValue={[]} />);
    expect(screen.getByText("No specifications provided.")).toBeInTheDocument();
  });

  it("renders non-empty object fields in a table and skips null, undefined, or empty string", () => {
    render(
      <DynamicSchemaDisplay
        schema={schema}
        labels={{ socket: "Socket", tdp: "TDP" }}
        defaultValue={{ socket: "AM5", tdp: 120, notes: null, empty_text: "" }}
      />
    );

    expect(screen.getByRole("cell", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "AM5" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "TDP" })).toBeInTheDocument();
    expect(screen.getByText("120 W")).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "notes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "empty_text" })).not.toBeInTheDocument();
  });

  it("shows an error message for unsupported schema types", () => {
    render(<DynamicSchemaDisplay schema={z.string()} labels={{}} defaultValue="hello" />);
    expect(screen.getByText("Unsupported spec display type.")).toBeInTheDocument();
  });
});
