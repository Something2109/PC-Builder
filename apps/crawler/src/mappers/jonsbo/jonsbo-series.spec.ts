import { mapRecord } from "../core/run";
import Fan from "./fan";
import { jonsboSeries } from "./helpers";

describe("Jonsbo series", () => {
  it.each([
    ["CR-1000", undefined],
    ["CR 1000 GT", undefined],
    ["CR-3000V2 White", undefined],
    ["TK-1 Black", undefined],
    ["D31 MESH Black", undefined],
    ["D41 MESH Black", undefined],
    ["C6 MAX White", undefined],
    ["Z20 MESH White", undefined],
    ["N5 Black", undefined],
    ["T9 Silver", undefined],
    ["V12 White", undefined],
    ["U4 Mini White", undefined],
    ["A4 Ver1.1 Gray", undefined],
    ["X400M CG White", undefined],
    ["MOD 3", undefined],
    ["MOD-3 Pink", undefined],
    ["MOD1-MINI", undefined],
    ["ZC-360W V2", undefined],
    ["ZA11 Black", undefined],
    ["UMX6S-G Silver(Window version)", undefined],
    ["HX6280 White", undefined],
    ["TW6 360 ARGB Black", undefined],
    ["SHADOW TW4-360 ARGB Ver 2.0", "SHADOW"],
    ["SHADOW 360", "SHADOW"],
    ["JELLYFISH 360", "JELLYFISH"],
    ["PISA A5 ARGB Grey", "PISA"],
    ["Eclipse PLUS W", "Eclipse"],
    ["12020", undefined],
  ])("maps %s to %s", (model, expected) => {
    expect(jonsboSeries(model)).toBe(expected);
  });

  it("omits series on models starting with a digit", () => {
    const { parts } = mapRecord("Jonsbo", Fan, { Model: "12020" });
    expect(parts[0]).not.toHaveProperty("series");
  });
});
