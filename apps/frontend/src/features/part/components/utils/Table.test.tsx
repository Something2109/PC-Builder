import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InfoComponent } from "./Table";

type Spec = {
  socket?: string | null;
  tdp?: number | null;
};

const components = {
  socket: ({ defaultValue }: { defaultValue?: string }) => <span>{defaultValue ?? "unset"}</span>,
  tdp: ({ defaultValue }: { defaultValue?: number }) => <span>{defaultValue ?? "none"}</span>,
};

const labels = {
  socket: "Socket",
  tdp: "TDP",
};

describe("InfoComponent", () => {
  it("renders all rows in non-strict mode even when values are missing", () => {
    const SpecTable = InfoComponent<Spec>(components, labels);
    render(<SpecTable defaultValue={{ socket: "AM5" }} />);

    expect(screen.getByRole("cell", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "AM5" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "TDP" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "none" })).toBeInTheDocument();
  });

  it("hides rows with missing or falsy values in strict mode", () => {
    const StrictSpecTable = InfoComponent<Spec>(components, labels, { strict: true });
    render(<StrictSpecTable defaultValue={{ socket: "AM5", tdp: null }} />);

    expect(screen.getByRole("cell", { name: "Socket" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "TDP" })).not.toBeInTheDocument();
  });
});
