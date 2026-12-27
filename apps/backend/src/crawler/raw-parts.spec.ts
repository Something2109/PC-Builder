import { CrawledPart } from "@pc-builder/shared/crawler";
import { Products } from "@pc-builder/shared/part";
import { Model } from "mongoose";

import { RawPartClass } from "./entities/RawPart.entity";
import { groupRawParts, rawPartWrites, saveRawParts } from "./raw-parts";

const part = (sessionId: string, url: string, record: Record<string, unknown>): CrawledPart => ({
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
