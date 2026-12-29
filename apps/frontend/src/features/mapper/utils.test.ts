import { SELF_ATTRIBUTE } from "@pc-builder/shared/part";
import { describe, expect, it } from "vitest";

import { MappingTrace } from "./types";
import {
  findMappedDTOPath,
  findSourceRawKey,
  flattenErrorObject,
  getErrorAtPath,
  hasErrorInSubtree,
  jsonToRows,
  rowsToJson,
} from "./utils";

describe("jsonToRows", () => {
  it("converts an object JSON string into key-value rows", () => {
    const input = JSON.stringify({
      name: "RTX 4090",
      cores: 16384,
      available: true,
      empty: null,
      specs: { vram: "24GB" },
      tags: ["gpu", "nvidia"],
    });

    expect(jsonToRows(input)).toEqual([
      { key: "name", value: "RTX 4090" },
      { key: "cores", value: "16384" },
      { key: "available", value: "true" },
      { key: "empty", value: "null" },
      { key: "specs", value: JSON.stringify({ vram: "24GB" }, null, 2) },
      { key: "tags", value: JSON.stringify(["gpu", "nvidia"], null, 2) },
    ]);
  });

  it("returns an empty array for invalid JSON", () => {
    expect(jsonToRows("{invalid json")).toEqual([]);
  });

  it("returns an empty array for non-object JSON", () => {
    expect(jsonToRows("null")).toEqual([]);
    expect(jsonToRows('"hello"')).toEqual([]);
    expect(jsonToRows("42")).toEqual([]);
    expect(jsonToRows("true")).toEqual([]);
  });

  it("treats JSON arrays as index-keyed objects", () => {
    expect(jsonToRows('["a", "b"]')).toEqual([
      { key: "0", value: "a" },
      { key: "1", value: "b" },
    ]);
  });
});

describe("rowsToJson", () => {
  it("converts rows back into a formatted JSON string and parses JSON objects and arrays", () => {
    const result = rowsToJson([
      { key: "name", value: "Ryzen 7" },
      { key: "specs", value: '  {"cores": 8}  ' },
      { key: "tags", value: '["cpu", "amd"]' },
    ]);

    expect(JSON.parse(result)).toEqual({
      name: "Ryzen 7",
      specs: { cores: 8 },
      tags: ["cpu", "amd"],
    });
    expect(result).toBe(
      JSON.stringify(
        {
          name: "Ryzen 7",
          specs: { cores: 8 },
          tags: ["cpu", "amd"],
        },
        null,
        2
      )
    );
  });

  it("skips blank keys and trims surrounding whitespace from keys", () => {
    const result = rowsToJson([
      { key: "", value: "ignored" },
      { key: "   ", value: "also ignored" },
      { key: "  brand  ", value: "Intel" },
    ]);

    expect(JSON.parse(result)).toEqual({ brand: "Intel" });
  });

  it("keeps JSON-looking values as raw strings when parsing fails", () => {
    const result = rowsToJson([
      { key: "badObj", value: "{not: valid json}" },
      { key: "badArr", value: "[1, 2, invalid]" },
    ]);

    expect(JSON.parse(result)).toEqual({
      badObj: "{not: valid json}",
      badArr: "[1, 2, invalid]",
    });
  });

  it("keeps primitive-looking values as strings", () => {
    const result = rowsToJson([
      { key: "count", value: "12" },
      { key: "active", value: "true" },
      { key: "empty", value: "null" },
    ]);

    expect(JSON.parse(result)).toEqual({
      count: "12",
      active: "true",
      empty: "null",
    });
  });
});

describe("flattenErrorObject", () => {
  it("returns a single entry when given a string", () => {
    expect(flattenErrorObject("Invalid payload")).toEqual({ "": "Invalid payload" });
    expect(flattenErrorObject("Required", "name")).toEqual({ name: "Required" });
  });

  it("returns an empty object for null and non-object primitives", () => {
    expect(flattenErrorObject(null)).toEqual({});
    expect(flattenErrorObject(undefined)).toEqual({});
    expect(flattenErrorObject(123)).toEqual({});
    expect(flattenErrorObject(false)).toEqual({});
  });

  it("flattens nested error objects and arrays with dot notation", () => {
    const errors = {
      name: "Required",
      specs: {
        tdp: "Must be positive",
        nested: {
          detail: "Invalid format",
        },
      },
      slots: ["Missing type", { speed: "Unsupported" }],
    };

    expect(flattenErrorObject(errors)).toEqual({
      name: "Required",
      "specs.tdp": "Must be positive",
      "specs.nested.detail": "Invalid format",
      "slots.0": "Missing type",
      "slots.1.speed": "Unsupported",
    });
  });

  it("omits non-string leaf values inside objects and applies an initial prefix", () => {
    expect(flattenErrorObject({ code: 400, flag: true, empty: null, msg: "Bad" }, "root")).toEqual({
      "root.msg": "Bad",
    });
  });
});

describe("getErrorAtPath", () => {
  const flatErrors = {
    name: "Required",
    "specs.tdp": "Must be positive",
  };

  it("returns the error message for an existing path", () => {
    expect(getErrorAtPath(flatErrors, "name")).toBe("Required");
    expect(getErrorAtPath(flatErrors, "specs.tdp")).toBe("Must be positive");
  });

  it("returns undefined when the path has no error", () => {
    expect(getErrorAtPath(flatErrors, "price")).toBeUndefined();
    expect(getErrorAtPath(flatErrors, "specs")).toBeUndefined();
  });
});

describe("hasErrorInSubtree", () => {
  const flatErrors = {
    name: "Required",
    "specs.tdp": "Must be positive",
    "mainboard_pcie.0.controller": "Invalid controller",
  };

  it("returns true for an exact path match", () => {
    expect(hasErrorInSubtree(flatErrors, "name")).toBe(true);
    expect(hasErrorInSubtree(flatErrors, "specs.tdp")).toBe(true);
  });

  it("returns true when a nested key exists under the prefix", () => {
    expect(hasErrorInSubtree(flatErrors, "specs")).toBe(true);
    expect(hasErrorInSubtree(flatErrors, "mainboard_pcie")).toBe(true);
    expect(hasErrorInSubtree(flatErrors, "mainboard_pcie.0")).toBe(true);
  });

  it("returns false for partial prefix matches without a dot boundary and for no match", () => {
    expect(hasErrorInSubtree(flatErrors, "spec")).toBe(false);
    expect(hasErrorInSubtree(flatErrors, "nam")).toBe(false);
    expect(hasErrorInSubtree(flatErrors, "price")).toBe(false);
    expect(hasErrorInSubtree({}, "name")).toBe(false);
  });
});

const sampleMappings: MappingTrace = {
  basic: [
    {
      rawKey: "Title",
      attribute: "product_name",
      matchType: "alias",
      matchScore: 0.9,
    },
    {
      rawKey: "Cost",
      attribute: "price",
      matchType: "exact",
      matchScore: 1,
    },
  ],
  info: [
    {
      rawKey: "PCIe Controller",
      info: "mainboard_pcie",
      attribute: "controller",
      matchType: "exact",
      matchScore: 1,
    },
    {
      rawKey: "Memory Info",
      info: "ram_spec",
      attribute: SELF_ATTRIBUTE,
      matchType: "fuzzy",
      matchScore: 0.8,
    },
  ],
};

describe("findSourceRawKey", () => {
  it("returns null when mappings are not provided", () => {
    expect(findSourceRawKey("name")).toBeNull();
  });

  it("matches basic mappings including the product_name alias", () => {
    expect(findSourceRawKey("name", sampleMappings)).toEqual({
      rawKey: "Title",
      matchType: "alias",
      matchScore: 0.9,
    });
    expect(findSourceRawKey("price", sampleMappings)).toEqual({
      rawKey: "Cost",
      matchType: "exact",
      matchScore: 1,
    });
  });

  it("does not match the unaliased product_name path directly", () => {
    expect(findSourceRawKey("product_name", sampleMappings)).toBeNull();
  });

  it("matches simple and nested array info mappings", () => {
    expect(findSourceRawKey("mainboard_pcie.controller", sampleMappings)).toEqual({
      rawKey: "PCIe Controller",
      matchType: "exact",
      matchScore: 1,
    });
    expect(findSourceRawKey("mainboard_pcie.0.controller", sampleMappings)).toEqual({
      rawKey: "PCIe Controller",
      matchType: "exact",
      matchScore: 1,
    });
  });

  it("matches SELF_ATTRIBUTE info mappings", () => {
    expect(findSourceRawKey(`ram_spec.${SELF_ATTRIBUTE}`, sampleMappings)).toEqual({
      rawKey: "Memory Info",
      matchType: "fuzzy",
      matchScore: 0.8,
    });
    expect(findSourceRawKey("ram_spec.other_field", sampleMappings)).toEqual({
      rawKey: "Memory Info",
      matchType: "fuzzy",
      matchScore: 0.8,
    });
  });

  it("returns null when there is no match", () => {
    expect(findSourceRawKey("unknown", sampleMappings)).toBeNull();
    expect(findSourceRawKey("mainboard_pcie.lanes", sampleMappings)).toBeNull();
  });
});

describe("findMappedDTOPath", () => {
  it("returns null when mappings are not provided or no match exists", () => {
    expect(findMappedDTOPath("Title")).toBeNull();
    expect(findMappedDTOPath("Missing", sampleMappings)).toBeNull();
  });

  it("maps basic raw keys and applies the product_name alias", () => {
    expect(findMappedDTOPath("Title", sampleMappings)).toBe("name");
    expect(findMappedDTOPath("Cost", sampleMappings)).toBe("price");
  });

  it("maps info raw keys and omits SELF_ATTRIBUTE from the path", () => {
    expect(findMappedDTOPath("PCIe Controller", sampleMappings)).toBe("mainboard_pcie.controller");
    expect(findMappedDTOPath("Memory Info", sampleMappings)).toBe("ram_spec");
  });

  it("joins multiple matching targets with a comma and space", () => {
    const multiMappings: MappingTrace = {
      basic: [
        {
          rawKey: "Label",
          attribute: "product_name",
          matchType: "alias",
          matchScore: 0.9,
        },
      ],
      info: [
        {
          rawKey: "Label",
          info: "general",
          attribute: "title",
          matchType: "fuzzy",
          matchScore: 0.75,
        },
        {
          rawKey: "Label",
          info: "summary",
          attribute: SELF_ATTRIBUTE,
          matchType: "exact",
          matchScore: 1,
        },
      ],
    };

    expect(findMappedDTOPath("Label", multiMappings)).toBe("name, general.title, summary");
  });
});
