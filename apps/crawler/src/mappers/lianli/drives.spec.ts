import { MapContext } from "../core/types";
import { driveBays } from "./drives";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Lian Li driveBays", () => {
  it("returns an empty list for missing text", () => {
    const { context, issues } = makeContext();
    expect(driveBays(undefined, context)).toEqual([]);
    expect(issues).toEqual([]);
  });

  it("takes the max per choice on each line and sums across lines", () => {
    const { context, issues } = makeContext();
    expect(driveBays('2 x 3.5" HDD or 3 x 2.5" SSD\n2 x 2.5" SSD', context)).toEqual([
      { place: "Drive Bay", form_factor: "2.5", count: 5 },
      { place: "Drive Bay", form_factor: "3.5", count: 2 },
    ]);
    expect(issues).toEqual([]);
  });

  it("counts shared bays for both drive sizes", () => {
    const { context, issues } = makeContext();
    expect(driveBays('2 x 3.5" HDD or 2.5" SSD', context)).toEqual([
      { place: "Drive Bay", form_factor: "2.5", count: 2 },
      { place: "Drive Bay", form_factor: "3.5", count: 2 },
    ]);
    expect(issues).toEqual([]);
  });

  it("takes the max across PSU mode layouts", () => {
    const { context, issues } = makeContext();
    expect(
      driveBays('SFX PSU Mode:\n4 x 2.5" SSD\nATX PSU Mode:\n2 x 3.5" HDD + 2 x 2.5" SSD', context)
    ).toEqual([
      { place: "Drive Bay", form_factor: "2.5", count: 4 },
      { place: "Drive Bay", form_factor: "3.5", count: 2 },
    ]);
    expect(issues).toEqual([]);
  });

  it("reports unclear drive bay descriptions and returns an empty list", () => {
    const { context, issues } = makeContext();
    expect(driveBays('2 x drive cage (3.5" HDD)', context)).toEqual([]);
    expect(driveBays('3.5" HDD without count', context)).toEqual([]);
    expect(issues).toEqual([
      {
        field: "case_hard_drive_support",
        reason: "unclear counts",
        value: '2 x drive cage (3.5" HDD)',
      },
      {
        field: "case_hard_drive_support",
        reason: "unclear counts",
        value: '3.5" HDD without count',
      },
    ]);
  });

  it("returns an empty list without an issue when no line mentions drive sizes or types", () => {
    const { context, issues } = makeContext();
    expect(driveBays("unparseable bay info", context)).toEqual([]);
    expect(issues).toEqual([]);
  });
});
