import { Products } from "@pc-builder/shared/part";
import { Model } from "mongoose";

import { RawPartClass } from "./entities/RawPart.entity";
import {
  groupRawParts,
  newestCrawlFirst,
  RawPart,
  rawPartWrites,
  readRawParts,
  saveRawParts,
} from "./raw-parts";

const part = (sessionId: string, url: string, record: Record<string, unknown>): RawPart => ({
  ...{ scraper: "lianli", sessionId, product: Products.FAN, url, record },
});

describe("rawPartWrites", () => {
  it("keeps every version of a page, and the same record only once", () => {
    const [black, white, again] = rawPartWrites([
      part("s1", "https://x.example/a", { color: "black", "M.2 $lots": 1 }),
      part("s1", "https://x.example/a", { color: "white" }),
      part("s2", "https://x.example/a", { color: "black", "M.2 $lots": 1 }),
    ]).map(({ updateOne }) => updateOne);

    expect(black.filter).not.toEqual(white.filter);
    expect(again.filter).toEqual(black.filter);
    // As text: a name with a dot or a dollar means something else in MongoDB
    expect(black.update.$set).toMatchObject({
      sessionId: "s1",
      record: '{"color":"black","M.2 $lots":1}',
    });
  });
});

describe("saveRawParts", () => {
  it("removes what the page said in an earlier crawl, only after the new is saved", async () => {
    const calls: unknown[][] = [];
    const model = {
      bulkWrite: async (list: unknown[]) => void calls.push(["write", list.length]),
      deleteMany: async (filter: unknown) => void calls.push(["delete", filter]),
    } as unknown as Model<RawPartClass>;

    await saveRawParts(model, [
      part("s2", "https://x.example/a", { color: "black" }),
      part("s2", "https://x.example/a", { color: "white" }),
    ]);

    expect(calls).toEqual([
      ["write", 2],
      [
        "delete",
        {
          ...{ scraper: "lianli", product: "fan", sessionId: { $ne: "s2" } },
          url: { $in: ["https://x.example/a"] },
        },
      ],
    ]);
  });
});

describe("saveRawParts without an address", () => {
  it("replaces nothing, as nothing tells what the record is of", async () => {
    const model = { bulkWrite: jest.fn(), deleteMany: jest.fn() };
    const { url: _, ...old } = part("s1", "", { Name: "Ryzen" });
    await saveRawParts(model as unknown as Model<RawPartClass>, [old]);

    expect(model.bulkWrite.mock.lastCall[0][0].updateOne.filter.url).toBeNull();
    expect(model.deleteMany).not.toHaveBeenCalled();
  });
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
