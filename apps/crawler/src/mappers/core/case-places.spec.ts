import { fans, radiators } from "./case-places";
import { MapContext } from "./types";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("core case places helpers", () => {
  describe("fans", () => {
    it("parses fan sizes per side and reuses the count for slash-separated sizes", () => {
      const { context, issues } = makeContext();
      expect(fans("Front: 3×120 / 2×140mm\nRear: 1×120/80mm\nTop: NA", context)).toEqual([
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 2 },
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Rear", form_factor: "80", count: 1 },
      ]);
      expect(issues).toEqual([]);
    });

    it("reports unsupported sides and unknown fan sizes", () => {
      const { context, issues } = makeContext();
      expect(fans("PSU Shroud: 2×120mm\nBottom: 2×999mm", context)).toEqual([]);
      expect(issues).toEqual([
        { field: "case_fan_support", reason: "no matching side", value: "PSU Shroud: 2×120mm" },
        { field: "case_fan_support", reason: "no matching size", value: "Bottom: 2×999mm" },
      ]);
    });
  });

  describe("radiators", () => {
    it("parses radiator sizes per side", () => {
      const { context, issues } = makeContext();
      expect(radiators("Front: 120/240/360mm", context)).toEqual([
        { case_side: "Front", form_factor: "120" },
        { case_side: "Front", form_factor: "240" },
        { case_side: "Front", form_factor: "360" },
      ]);
      expect(issues).toEqual([]);
    });

    it("reports pre-installed slots, unknown sides and unknown sizes", () => {
      const { context, issues } = makeContext();
      expect(
        radiators("Top: Pre-Installed 360mm\nPSU Shroud: 240mm\nRear: 120/999mm", context)
      ).toEqual([{ case_side: "Rear", form_factor: "120" }]);
      expect(issues).toEqual([
        {
          field: "case_radiator_support",
          reason: "place of the installed radiator",
          value: "Top: Pre-Installed 360mm",
        },
        {
          field: "case_radiator_support",
          reason: "no matching side",
          value: "PSU Shroud: 240mm",
        },
        { field: "case_radiator_support", reason: "no matching size", value: "Rear: 999" },
      ]);
    });
  });
});
