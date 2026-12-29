import { mapRecord } from "../core/run";
import Fan from "./fan";
import { jonsboSeries } from "./helpers";

describe("Jonsbo series", () => {
  it.each([
    ["CR-1000", "CR"],
    ["CR 1000 GT", "CR"],
    ["CR-3000V2 White", "CR"],
    ["TK-1 Black", "TK"],
    ["D31 MESH Black", "D Series"],
    ["D41 MESH Black", "D Series"],
    ["C6 MAX White", "C Series"],
    ["Z20 MESH White", "Z Series"],
    ["N5 Black", "N Series"],
    ["T9 Silver", "T Series"],
    ["V12 White", "V Series"],
    ["U4 Mini White", "U Series"],
    ["A4 Ver1.1 Gray", "A Series"],
    ["X400M CG White", "X Series"],
    ["MOD 3", "MOD"],
    ["MOD-3 Pink", "MOD"],
    ["MOD1-MINI", "MOD"],
    ["ZC-360W V2", "ZC"],
    ["ZA11 Black", "ZA"],
    ["UMX6S-G Silver(Window version)", "UMX"],
    ["HX6280 White", "HX"],
    ["TW6 360 ARGB Black", "TW"],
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
