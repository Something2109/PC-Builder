import { describe, expect, it } from "vitest";

import { countPages, pageHref, parsePositive, toSearchParams } from "./paging";

describe("parsePositive", () => {
  it.each(["abc", "0", "-1", "1.5", "", "1e3", "99999999999999", null, undefined])(
    "gives the fallback for %s",
    (value) => expect(parsePositive(value, 1)).toBe(1)
  );

  it("reads a page number", () => expect(parsePositive("12", 1)).toBe(12));
});

describe("pageHref", () => {
  it("leaves the first page and the usual size out", () =>
    expect(pageHref("/part/cpu", "page=4&limit=50", 1, 50)).toBe("/part/cpu"));

  it("keeps the filters, repeated ones too", () =>
    expect(pageHref("/part/cpu", "socket=AM4&socket=AM5&page=2", 3, 20)).toBe(
      "/part/cpu?socket=AM4&socket=AM5&limit=20&page=3"
    ));
});

it("counts at least one page", () => {
  expect(countPages(0, 50)).toBe(1);
  expect(countPages(101, 50)).toBe(3);
});

it("reads repeated parameters", () =>
  expect(toSearchParams({ a: ["1", "2"], b: "3", c: undefined }).toString()).toBe("a=1&a=2&b=3"));
