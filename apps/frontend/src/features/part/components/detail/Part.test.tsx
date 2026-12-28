import Part, { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { PartTable } from "./Part";

vi.mock("@/features/auth", () => ({ Guard: () => null }));
vi.mock("@/features/build/components/AddToBuildButton", () => ({ default: () => null }));

const intel = { id: 5, name: "Intel", slug: "intel" };
const xeon = { id: 164, name: "Legacy Xeon", slug: "legacy-xeon" };
const cpu = (names: Pick<Part.Detail, "brand" | "series">) =>
  ({ id: "a", part: Products.CPU, name: "Xeon 3.20", slug: "xeon", ...names }) as Part.Detail;

it("leads to the pages of the brand and of the series", () => {
  render(<PartTable defaultValue={cpu({ brand: intel, series: xeon })} linkNames />);
  expect(screen.getByRole("link", { name: "Intel" })).toHaveAttribute("href", "/brand/intel");
  expect(screen.getByRole("link", { name: "Legacy Xeon" })).toHaveAttribute(
    ...["href", "/brand/intel/series/legacy-xeon"]
  );
});

it("only names a series without an address", () => {
  render(
    <PartTable defaultValue={cpu({ brand: intel, series: { ...xeon, slug: null } })} linkNames />
  );
  expect(screen.getByText("Legacy Xeon")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Legacy Xeon" })).toBeNull();
});

it("only names them where a link would leave the build", () => {
  render(<PartTable defaultValue={cpu({ brand: intel, series: xeon })} />);
  expect(screen.getByText("Intel")).toBeInTheDocument();
  expect(screen.queryByRole("link")).toBeNull();
});

it("draws a part without a brand", () => {
  render(<PartTable defaultValue={cpu({ brand: null, series: null })} linkNames />);
  expect(screen.queryByRole("link")).toBeNull();
});
