import { SampleBuild, SampleUse } from "@pc-builder/shared/build/saved";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SampleBuildList from "./SampleBuildList";

vi.mock("@/features/retail/components/BuildTotal", () => ({
  default: ({ partIds }: { partIds: string[] }) => <span>Total of {partIds.join("+")}</span>,
}));

const sample = (name: string, use: SampleUse): SampleBuild => ({
  ...{ name, use, shareId: `link-${name}`, partIds: ["a", "b", "b"] },
  updatedAt: "2026-12-26T00:00:00Z",
});

it("groups the samples by use, with a link and the price of each", () => {
  render(
    <SampleBuildList
      samples={[
        sample("Fast", SampleUse.GAMING),
        sample("Quiet", SampleUse.OFFICE),
        sample("Faster", SampleUse.GAMING),
      ]}
    />
  );

  const titles = screen.getAllByRole("heading").map(({ textContent }) => textContent);
  expect(titles).toEqual(["Office and study", "Quiet", "Gaming", "Fast", "Faster"]);
  expect(screen.getByRole("link", { name: /Quiet/ })).toHaveAttribute(
    "href",
    "/build/shared/link-Quiet"
  );
  expect(screen.getAllByText("Total of a+b+b")).toHaveLength(3);
  expect(screen.getAllByText("3 parts")).toHaveLength(3);
});

it("leads to the planner without any sample", () => {
  render(<SampleBuildList samples={[]} />);
  expect(screen.getByRole("link", { name: /Open the planner/ })).toHaveAttribute("href", "/build");
});
