import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

import { RawPart, saveRawParts } from "./raw-parts";

const PAGE = "https://x.example/a";

const part = (sessionId: string, url: string | undefined, record: object): RawPart => ({
  ...{ scraper: "lianli", sessionId, product: Products.FAN, url },
  record: record as Record<string, unknown>,
});

describeOnMySQL("The crawled parts", () => {
  let close: () => Promise<void>;
  let model: any;

  const stored = async () =>
    (await model.findAll({ order: ["id"], raw: true })).map(
      ({ sessionId, url, record }: any) => [sessionId, url, JSON.parse(record)] as const
    );

  beforeAll(async () => {
    const database = await openTestDatabase();
    close = database.close;
    model = database.connection.models.raw_part;
  }, 60_000);

  afterAll(() => close?.());
  beforeEach(() => model.destroy({ where: {} }));

  it("keeps every version of a page as it is, and the same record only once", async () => {
    const black = { color: "black", "M.2 $lots": 1, note: "Quạt 😀 \ud83d" };
    await saveRawParts(model, [
      part("s1", PAGE, black),
      part("s1", PAGE, { color: "white" }),
      part("s1", PAGE, black),
    ]);

    expect(await stored()).toEqual([
      ["s1", PAGE, black],
      ["s1", PAGE, { color: "white" }],
    ]);
  });

  it("replaces what the page said in an earlier crawl, and nothing else", async () => {
    await saveRawParts(model, [
      part("s1", PAGE, { color: "black" }),
      part("s1", PAGE, { color: "red" }),
      part("s1", "https://x.example/A", { color: "other page" }),
      { ...part("s1", PAGE, { color: "red" }), scraper: "asus" },
    ]);

    await saveRawParts(model, [part("s2", PAGE, { color: "black" })]);

    expect(await stored()).toEqual([
      ["s2", PAGE, { color: "black" }],
      ["s1", "https://x.example/A", { color: "other page" }],
      ["s1", PAGE, { color: "red" }],
    ]);
  });

  it("keeps a record without a page once, and it replaces nothing", async () => {
    await saveRawParts(model, [part("s1", undefined, { Name: "a" })]);
    await saveRawParts(model, [
      part("s2", undefined, { Name: "a" }),
      part("s2", undefined, { Name: "b" }),
    ]);

    expect(await stored()).toEqual([
      ["s2", null, { Name: "a" }],
      ["s2", null, { Name: "b" }],
    ]);
  });

  it("keeps a long address and a long record", async () => {
    const url = `${PAGE}?q=${"x".repeat(3000)}`;
    const record = { text: "y".repeat(200_000) };
    await saveRawParts(model, [part("s1", url, record)]);

    expect(await stored()).toEqual([["s1", url, record]]);
  });
});
