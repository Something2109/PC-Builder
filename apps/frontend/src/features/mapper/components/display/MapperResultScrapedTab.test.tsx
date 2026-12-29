import { SELF_ATTRIBUTE } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MapperResultScrapedTab } from "./MapperResultScrapedTab";

describe("MapperResultScrapedTab", () => {
  it("shows a fallback message when there are no raw specs", () => {
    render(<MapperResultScrapedTab raw={{}} />);

    expect(screen.getByText("No raw specs available.")).toBeInTheDocument();
  });

  it("lists raw specs with their mapped DTO paths or marks them unused", () => {
    render(
      <MapperResultScrapedTab
        raw={{
          Model: "RTX 4090",
          Chipset: "Z790",
          Power: "850 W",
          Extra: "unused",
        }}
        mappings={{
          basic: [
            { rawKey: "Model", attribute: "product_name", matchType: "exact", matchScore: 1 },
          ],
          info: [
            {
              rawKey: "Chipset",
              info: "mainboard_chipset",
              attribute: SELF_ATTRIBUTE,
              matchType: "alias",
              matchScore: 1,
            },
            {
              rawKey: "Power",
              info: "psu_spec",
              attribute: "wattage",
              matchType: "fuzzy",
              matchScore: 0.9,
            },
            {
              rawKey: "Power",
              info: "gpu_spec",
              attribute: "minimum_psu",
              matchType: "fuzzy",
              matchScore: 0.8,
            },
          ],
        }}
      />
    );

    expect(screen.getByText("name")).toBeInTheDocument();
    expect(screen.getByText("mainboard_chipset")).toBeInTheDocument();
    expect(screen.getByText("psu_spec.wattage, gpu_spec.minimum_psu")).toBeInTheDocument();
    expect(screen.getByText("Skipped / Unused")).toBeInTheDocument();
  });
});
