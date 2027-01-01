import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import GraphicCardPortTable from "./GraphicCardPort";

describe("GraphicCardPortTable", () => {
  it("lists each display port type, name, and count", () => {
    render(
      <GraphicCardPortTable
        defaultValue={[
          { type: "HDMI", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "DisplayPort", name: "DisplayPort 2.1", count: 3 },
        ]}
      />
    );

    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("HDMI")).toBeInTheDocument();
    expect(within(rows[1]).getByText("HDMI 2.1 Type A, Standard")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();

    expect(within(rows[2]).getByText("DisplayPort")).toBeInTheDocument();
    expect(within(rows[2]).getByText("DisplayPort 2.1")).toBeInTheDocument();
    expect(within(rows[2]).getByText("3")).toBeInTheDocument();
  });
});
