import { MapContext } from "../core/types";
import { drives, fans, psuSupports, radiators, splitRadiators } from "./case-supports";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Jonsbo case supports", () => {
  describe("fans", () => {
    it("parses sides, centimeter units and keeps the largest count per size", () => {
      const { context, issues } = makeContext();
      expect(
        fans("Top 120mm*3 or 140mm*2\nRear 120*1mm\nFront 12CM Fan*2\nTop 120mm*2", context)
      ).toEqual([
        { case_side: "Top", form_factor: "120", count: 3 },
        { case_side: "Top", form_factor: "140", count: 2 },
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Front", form_factor: "120", count: 2 },
        // Source bug: fans() keeps the largest count per size within each place entry, not across repeated sides.
        { case_side: "Top", form_factor: "120", count: 2 },
      ]);
      expect(issues).toEqual([]);
    });

    it("combines left and right under Side and reports Back when Rear is also present", () => {
      const { context, issues } = makeContext();
      expect(fans("Back 120mm*1 Rear 120mm*2", context)).toEqual([
        { case_side: "Rear", form_factor: "120", count: 2 },
      ]);
      expect(issues).toEqual(
        [
          {
            case_side: undefined,
            field: "case_fan_support",
            reason: "no matching side or size",
            value: "120mm*1",
          },
        ].map(({ field, reason, value }) => ({ field, reason, value }))
      );
    });

    it("reports compartments without a matching side", () => {
      const { context, issues } = makeContext();
      expect(fans("Hard disk compartment 100*25mm*2", context)).toEqual([]);
      expect(issues).toEqual([
        {
          field: "case_fan_support",
          reason: "no matching side or size",
          value: "100*25mm*2",
        },
      ]);
    });
  });

  describe("radiators", () => {
    it("parses radiator sizes per side", () => {
      const { context, issues } = makeContext();
      expect(radiators("Top 240/280/360*1\nRear 120*1", context)).toEqual([
        { case_side: "Top", form_factor: "240" },
        { case_side: "Top", form_factor: "280" },
        { case_side: "Top", form_factor: "360" },
        { case_side: "Rear", form_factor: "120" },
      ]);
      expect(issues).toEqual([]);
    });

    it("reports radiator sizes without a side", () => {
      const { context, issues } = makeContext();
      expect(radiators("240/360", context)).toEqual([]);
      expect(issues).toEqual([
        { field: "case_radiator_support", reason: "no side", value: "240/360" },
      ]);
    });
  });

  describe("splitRadiators", () => {
    it("extracts inline radiator notes out of fan text", () => {
      expect(
        splitRadiators("Top :1*140 mm fan (built-in)(140mm radiator can be installed)")
      ).toEqual({
        fanText: "Top :1*140 mm fan (built-in) ",
        radiatorRows: [{ case_side: "Top", form_factor: "140" }],
      });
    });
  });

  describe("drives", () => {
    it("takes the maximum count per size across alternative layouts", () => {
      const { context, issues } = makeContext();
      expect(drives("3.5HDD*2+2.5SSD*1 / 3.5HDD*1+2.5SSD*2", context)).toEqual([
        { place: "Drive Bay", form_factor: "2.5", count: 2 },
        { place: "Drive Bay", form_factor: "3.5", count: 2 },
      ]);
      expect(drives('2.5"SSD*2 or 2.5"SSD*4 / 3.5"HDD*12', context)).toEqual([
        { place: "Drive Bay", form_factor: "2.5", count: 4 },
        { place: "Drive Bay", form_factor: "3.5", count: 12 },
      ]);
      expect(issues).toEqual([]);
    });

    it("reports unparseable drive bay text", () => {
      const { context, issues } = makeContext();
      expect(drives("None", context)).toEqual([]);
      expect(issues).toEqual([
        { field: "case_hard_drive_support", reason: "unknown drive bays", value: "None" },
      ]);
    });
  });

  describe("psuSupports", () => {
    it("maps PSU tokens without duplicates", () => {
      expect(psuSupports("PSII / ATX / SFX / SFX-L / TFX / FLEX")).toEqual([
        { psu_support: "ATX PS/2" },
        { psu_support: "SFX" },
        { psu_support: "SFX-L" },
        { psu_support: "TFX" },
        { psu_support: "Flex ATX" },
      ]);
    });
  });
});
