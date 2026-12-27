import { ConfigService } from "@nestjs/config";
import { Products } from "@pc-builder/shared/part";
import { Model } from "mongoose";
import { RetailService } from "src/retail/retail.service";

import PartInformation from "@/models/parts/PartInformation.entity";

import { CrawlerService } from "./crawler.service";
import { CrawlProcessLogClass } from "./entities/CrawlProcessLog.entity";
import { RawPartClass } from "./entities/RawPart.entity";

describe("CrawlerService", () => {
  const retail = { save: jest.fn() };
  const parts = { findAll: jest.fn() };
  const rawParts = { distinct: jest.fn() };
  const service = new CrawlerService(
    new ConfigService(),
    retail as unknown as RetailService,
    {} as Model<CrawlProcessLogClass>,
    parts as unknown as typeof PartInformation,
    rawParts as unknown as Model<RawPartClass>
  );

  it("asks the crawler to leave out the saved products only when told to", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockImplementation(async () => Response.json({ message: "started" }));
    const body = () => JSON.parse(fetchMock.mock.lastCall![1]!.body as string);

    await service.startCrawl({ name: "gskill", products: [Products.PSU], skipKnown: true });
    expect(body()).toEqual({ name: "gskill", products: [Products.PSU], skipKnown: true });
    await service.startCrawl({ name: "gskill" });
    expect(body()).toEqual({ name: "gskill" });
    fetchMock.mockRestore();
  });

  it("lists the pages of the saved parts and of those waiting to be imported", async () => {
    parts.findAll.mockResolvedValue([{ url: "https://brand.example/a" }]);
    rawParts.distinct.mockResolvedValue([
      null,
      "https://brand.example/a",
      "https://brand.example/b",
    ]);
    expect(await service.knownParts()).toEqual([
      "https://brand.example/a",
      "https://brand.example/b",
    ]);
  });

  it("names the shop after its products, and leaves out a picture which is too long", async () => {
    const result = { name: "CPU", price: 1000, availability: true };
    const info = { product: Products.CPU, url: "https://apis-web.hacom.vn/api/list" };
    const img = "https://cdn.example/";

    await service.ingestProducts([
      { result: { ...result, link: "https://hacom.vn/a", img: img + "a" }, info },
      { result: { ...result, link: "https://hacom.vn/b", img: img + "b".repeat(255) }, info },
    ]);

    expect(retail.save).toHaveBeenCalledWith([
      expect.objectContaining({ retailer: "hacom", link: "https://hacom.vn/a", img: img + "a" }),
      expect.objectContaining({ retailer: "hacom", link: "https://hacom.vn/b", img: null }),
    ]);
  });
});
