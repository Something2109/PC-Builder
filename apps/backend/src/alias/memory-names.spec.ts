import { InternalConnectors } from "@pc-builder/shared/interface";
import { parseSingleValue } from "@pc-builder/shared/part/mapper/parser";

describe("memory names of the part mapper", () => {
  it.each([
    ["GDDR3", "GDDR3"],
    ["DDR3", "DDR3"],
    ["GDDR5X 256-bit", "GDDR5X"],
    ["HBM2E", "HBM2E"],
    ["DDR2", "DDR2"],
    ["GDDR2", "GDDR2"],
  ])("reads the graphics memory %s", (text, name) => {
    expect(parseSingleValue(text, "type", InternalConnectors.SGRAM)).toBe(name);
  });

  it.each([
    ["LPDDR5X-8533", "LPDDR5X"],
    ["LPDDR5", "LPDDR5"],
    ["LPDDR4x 4267 MT/s", "LPDDR4X"],
    ["DDR5 5600 MT/s", "DDR5"],
    ["LPDDR2 800", "LPDDR2"],
    ["LPDDR1", "LPDDR1"],
  ])("reads the memory %s", (text, name) => {
    expect(parseSingleValue(text, "type", InternalConnectors.RAM)).toBe(name);
  });
});
