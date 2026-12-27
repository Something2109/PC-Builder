import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Products } from "@pc-builder/shared/part";
import { RetailService } from "src/retail/retail.service";

import CrawlProcessLog from "@/models/crawler/CrawlProcessLog.entity";
import RawPartModel from "@/models/crawler/RawPart.entity";
import PartInformation from "@/models/parts/PartInformation.entity";

import { CrawlerService } from "./crawler.service";

describe("CrawlerService", () => {
  const retail = { save: jest.fn() };
  const parts = { findAll: jest.fn() };
  const logs = { destroy: jest.fn() };
  const rawParts = { findAll: jest.fn() };
  const service = new CrawlerService(
    new ConfigService(),
    retail as unknown as RetailService,
    logs as unknown as typeof CrawlProcessLog,
    parts as unknown as typeof PartInformation,
    rawParts as unknown as typeof RawPartModel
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
    rawParts.findAll.mockResolvedValue([
      { url: "https://brand.example/a" },
      { url: "https://brand.example/b" },
      { url: "https://brand.example/b" },
    ]);
    expect(await service.knownParts()).toEqual([
      "https://brand.example/a",
      "https://brand.example/b",
    ]);
  });

  it("deletes the old logs at the start and every day, even after a failure", async () => {
    jest.useFakeTimers();
    const error = jest.spyOn(Logger.prototype, "error").mockImplementation();
    logs.destroy.mockRejectedValueOnce(new Error("no table")).mockResolvedValue(0);

    await service.onApplicationBootstrap();
    expect(logs.destroy).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(logs.destroy).toHaveBeenCalledTimes(2);

    service.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(logs.destroy).toHaveBeenCalledTimes(2);
    error.mockRestore();
    jest.useRealTimers();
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
