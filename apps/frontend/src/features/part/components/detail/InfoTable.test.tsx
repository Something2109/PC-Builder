import { Infos } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InfoTable } from "./InfoTable";

describe("InfoTable", () => {
  it("renders nothing when there is no value or an empty list", () => {
    const { container: empty } = render(<InfoTable info={Infos.CPU_SPEC} />);
    expect(empty).toBeEmptyDOMElement();

    const { container: emptyList } = render(<InfoTable info={Infos.CASE_PSU} defaultValue={[]} />);
    expect(emptyList).toBeEmptyDOMElement();
  });

  it("shows a titled table for single specification objects", () => {
    render(
      <InfoTable
        info={Infos.CPU_SPEC}
        defaultValue={{
          family: "Core",
          socket: "LGA1700",
          total_cores: 24,
          total_threads: 32,
          lithography: null,
        }}
      />
    );

    expect(screen.getByRole("heading", { name: "CPU Specs" })).toBeInTheDocument();
    expect(screen.getByText("Family")).toBeInTheDocument();
    expect(screen.getByText("Core")).toBeInTheDocument();
    expect(screen.getByText("Socket")).toBeInTheDocument();
    expect(screen.getByText("LGA1700")).toBeInTheDocument();
    expect(screen.getByText("Total Cores")).toBeInTheDocument();
    expect(screen.getByText("24")).toBeInTheDocument();
    expect(screen.queryByText("Lithography")).not.toBeInTheDocument();
  });

  it("lazy-loads the detail table for list specifications", async () => {
    render(
      <InfoTable
        info={Infos.CASE_PSU}
        defaultValue={[{ psu_support: "ATX PS/2" }, { psu_support: "SFX" }]}
      />
    );

    expect(screen.getByRole("heading", { name: "Case PSU Support" })).toBeInTheDocument();
    expect(await screen.findByText("ATX PS/2, SFX")).toBeInTheDocument();
  });
});
