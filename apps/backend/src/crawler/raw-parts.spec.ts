import { Products } from "@pc-builder/shared/part";

import { groupRawParts, newestCrawlFirst, RawPart, readRawParts } from "./raw-parts";

const part = (sessionId: string, url: string, record: Record<string, unknown>): RawPart => ({
  ...{ scraper: "lianli", sessionId, product: Products.FAN, url, record },
});

describe("newestCrawlFirst", () => {
  it("puts the last crawl first, and keeps the order inside of a crawl", () => {
    const stored = (sessionId: string, name: string, day: number) => ({
      ...{ sessionId, name, updatedAt: new Date(2026, 1, day) },
    });
    const list = [stored("old", "a", 1), stored("new", "b", 3), stored("old", "c", 2)];
    expect(newestCrawlFirst(list).map(({ name }) => name)).toEqual(["b", "a", "c"]);
  });
});

describe("readRawParts", () => {
  it("is the reverse of groupRawParts, and leaves out what is not a record", () => {
    const record = { url: "https://x.example/a", Model: "a" };
    expect(readRawParts("arkintel", "cpu.json", [record, "https://x.example/b"], "s1")).toEqual([
      { ...part("s1", record.url, record), scraper: "intel", product: Products.CPU },
    ]);
    expect(readRawParts("amd", "cpu.json", [{ Name: "b" }], "s1")[0].url).toBeUndefined();
    expect(readRawParts("arkintel", "links.json", [record], "s1")).toEqual([]);
    expect(readRawParts("arkintel", "cpu.json", { not: "a list" }, "s1")).toEqual([]);
  });
});

describe("groupRawParts", () => {
  it("uses the files the mappers read", () => {
    const stored = (scraper: string, product: Products, name: string) => ({
      ...{ scraper, product, record: JSON.stringify({ name }) },
    });
    const files = groupRawParts([
      stored("intel", Products.CPU, "a"),
      stored("asus", Products.PSU, "b"),
      stored("lianli", Products.FAN, "c"),
      stored("lianli", Products.FAN, "d"),
    ]);
    expect(Object.fromEntries(files)).toEqual({
      "parts/arkintel/cpu.json": [{ name: "a" }],
      "parts/odinapiasus/psu.json": [{ name: "b" }],
      "parts/lianli/fan.json": [{ name: "c" }, { name: "d" }],
    });
  });
});
