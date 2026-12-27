import { ConfigService } from "@nestjs/config";
import { CrawlProcessLog, CrawlTraceQuerySchema } from "@pc-builder/shared/crawler";
import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

const DAY = 24 * 60 * 60 * 1000;

const trace = (values: Partial<CrawlProcessLog> = {}): CrawlProcessLog => ({
  sessionId: "s1",
  scraperName: "hacom",
  product: Products.CPU,
  url: "https://hacom.vn/a",
  status: "SUCCESS",
  fetchStage: { statusCode: 200, responseTimeMs: 12 },
  extractStage: { success: true, itemsCount: 1 },
  parseStage: { success: true, parsedResult: { name: "CPU", tags: ["a", "b"] } },
  createdAt: new Date().toISOString(),
  ...values,
});

describeOnMySQL("The logs of the crawls", () => {
  let close: () => Promise<void>;
  let model: any;
  let service: any;

  const read = (query: object = {}) => service.getCrawlTraces(CrawlTraceQuerySchema.parse(query));
  const urls = async (query?: object) => (await read(query)).list.map(({ url }: any) => url);

  beforeAll(async () => {
    const database = await openTestDatabase();
    close = database.close;
    model = database.connection.models.crawl_process_log;
    const { CrawlerService } = require("./crawler.service");
    service = new CrawlerService(new ConfigService(), {}, model, {}, {});
  }, 60_000);

  afterAll(() => close?.());
  beforeEach(() => model.destroy({ where: {} }));

  it("gives back what the crawler sent", async () => {
    const failed = trace({
      url: `https://hacom.vn/${"long".repeat(500)}`,
      status: "FAILED",
      fetchStage: { statusCode: 500, responseTimeMs: 3, rawPayload: "<p>Lỗi 😀 \u0000</p>" },
      parseStage: { success: false },
      errorDetails: { stage: "parse", message: "No name", stack: "at line 1" },
      createdAt: "2026-12-26T10:00:00.000Z",
    });

    expect(await service.ingestCrawlTraces([failed])).toEqual({ count: 1 });

    const [stored] = JSON.parse(JSON.stringify((await read()).list));
    expect(stored).toEqual({ ...failed, id: expect.any(Number) });
  });

  it("lists the newest first, in pages, with the asked filters", async () => {
    const at = (second: number) => new Date(Date.now() - DAY + second * 1000).toISOString();
    await service.ingestCrawlTraces([
      trace({ url: "https://a.vn/1", createdAt: at(1) }),
      trace({ url: "https://a.vn/3", createdAt: at(3), status: "FAILED" }),
      trace({ url: "https://a.vn/2", createdAt: at(2), product: Products.PSU }),
      trace({ url: "https://a.vn/other", createdAt: at(4), sessionId: "s2" }),
    ]);

    expect(await urls({ sessionId: "s1" })).toEqual([3, 2, 1].map((n) => `https://a.vn/${n}`));
    expect(await urls({ sessionId: "s1", status: "FAILED" })).toEqual(["https://a.vn/3"]);
    expect(await urls({ product: Products.PSU })).toEqual(["https://a.vn/2"]);
    expect(await urls({ scraperName: "nope" })).toEqual([]);

    const { list, ...page } = await read({ sessionId: "s1", page: 2, limit: 2 });
    expect(list.map(({ url }: any) => url)).toEqual(["https://a.vn/1"]);
    expect(page).toEqual({ total: 3, page: 2, limit: 2, pages: 2 });
  });

  it("lists many logs which keep a whole page", async () => {
    const rawPayload = "x".repeat(50_000);
    const logs = Array.from({ length: 50 }, () =>
      trace({ status: "FAILED", fetchStage: { statusCode: 200, responseTimeMs: 1, rawPayload } })
    );
    for (let batch = 0; batch < 4; batch++) await service.ingestCrawlTraces(logs);

    for (const query of [
      {},
      { sessionId: "s1" },
      { product: Products.CPU },
      { status: "FAILED" },
    ]) {
      expect((await read({ ...query, limit: 200 })).list).toHaveLength(200);
    }
  });

  it("takes a page cut in the middle of a character", async () => {
    const rawPayload = "😀".slice(0, 1);
    await service.ingestCrawlTraces([
      trace({ fetchStage: { statusCode: 200, responseTimeMs: 1, rawPayload } }),
    ]);

    expect((await read()).list[0].fetchStage.rawPayload).toBe("\ufffd");
  });

  it("deletes the logs older than 14 days", async () => {
    const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
    await service.ingestCrawlTraces([
      trace({ url: "https://a.vn/old", createdAt: ago(15) }),
      trace({ url: "https://a.vn/kept", createdAt: ago(13) }),
    ]);

    await service.deleteOldTraces();

    expect(await urls()).toEqual(["https://a.vn/kept"]);
  });
});
