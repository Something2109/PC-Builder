import {
  getEnumOptions,
  getInnerSchema,
  getLevenshteinDistance,
  normalizeDomain,
  normalizeKey,
} from "@pc-builder/shared/part/mapper/utils";
import { z } from "zod";

describe("normalizeKey", () => {
  it("lowercases and removes everything except ASCII letters and digits", () => {
    expect(normalizeKey("Total Cores (#)")).toBe("totalcores");
    expect(normalizeKey("L3_Cache-Size!")).toBe("l3cachesize");
    expect(normalizeKey("PCIe 5.0 x16")).toBe("pcie50x16");
    expect(normalizeKey("CPU™®")).toBe("cpu");
  });

  it("returns an empty string when no alphanumeric characters exist", () => {
    expect(normalizeKey("")).toBe("");
    expect(normalizeKey("  ---  ")).toBe("");
  });
});

describe("normalizeDomain", () => {
  it("strips https, www, .com, .vn, and dots while leaving paths intact", () => {
    expect(normalizeDomain("https://www.intel.com")).toBe("intel");
    expect(normalizeDomain("https://www.gearvn.com.vn")).toBe("gearvn");
    expect(normalizeDomain("https://ark.intel.com/content")).toBe("arkintel/content");
  });

  it("leaves http:// untouched and treats the dot in www. as a wildcard", () => {
    expect(normalizeDomain("http://example.com")).toBe("http://example");
    expect(normalizeDomain("https://wwwxexample.com")).toBe("example");
  });
});

describe("getLevenshteinDistance", () => {
  it("computes single-character edit distances accurately", () => {
    expect(getLevenshteinDistance("cpu", "cpu")).toBe(0);
    expect(getLevenshteinDistance("", "")).toBe(0);
    expect(getLevenshteinDistance("", "abc")).toBe(3);
    expect(getLevenshteinDistance("abc", "")).toBe(3);
    expect(getLevenshteinDistance("cat", "hat")).toBe(1);
    expect(getLevenshteinDistance("cat", "cats")).toBe(1);
    expect(getLevenshteinDistance("cats", "cat")).toBe(1);
    expect(getLevenshteinDistance("kitten", "sitting")).toBe(3);
    expect(getLevenshteinDistance("CPU", "cpu")).toBe(3);
  });
});

describe("getInnerSchema", () => {
  it("returns non-wrapper schemas unchanged", () => {
    const schema = z.string();
    expect(getInnerSchema(schema)).toBe(schema);
  });

  it("unwraps optional, nullable, default, and nested wrappers", () => {
    expect(getInnerSchema(z.string().optional()).constructor.name).toBe("ZodString");
    expect(getInnerSchema(z.number().nullable()).constructor.name).toBe("ZodNumber");
    expect(getInnerSchema(z.string().default("x")).constructor.name).toBe("ZodString");
    expect(getInnerSchema(z.string().default("x").nullable().optional()).constructor.name).toBe(
      "ZodString"
    );
  });
});

describe("getEnumOptions", () => {
  it("extracts options from ZodEnum and legacy _def shapes", () => {
    expect(getEnumOptions(z.enum(["DDR4", "DDR5"]))).toEqual(["DDR4", "DDR5"]);
    expect(getEnumOptions({ _def: { values: ["a", "b"] } })).toEqual(["a", "b"]);
    expect(getEnumOptions({ _def: { entries: { x: "x", y: "y" } } })).toEqual(["x", "y"]);
  });

  it("returns an empty array for objects without enum options", () => {
    expect(getEnumOptions({})).toEqual([]);
    expect(getEnumOptions(z.string())).toEqual([]);
  });
});
