import { INestApplication, Logger } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Products } from "@pc-builder/shared/part";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { CrawlerController } from "./crawler.controller";
import { CrawlerService } from "./crawler.service";

const TOKEN = "test-crawler-token";

const item = {
  result: { name: "Part A" },
  info: { product: Object.values(Products)[0], url: "https://shop.example/part-a" },
};

const part = {
  scraper: "nvidia",
  sessionId: "s1",
  product: Object.values(Products)[0],
  url: "https://brand.example/part-a",
  record: { name: "Part A", memory: { size: 8 } },
};

const trace = {
  sessionId: "s1",
  scraperName: "shop.example",
  product: Object.values(Products)[0],
  url: "https://shop.example/part-a",
  status: "SUCCESS",
  fetchStage: { statusCode: 200, responseTimeMs: 12 },
  extractStage: { success: true, itemsCount: 1 },
  parseStage: { success: true },
};

describe("CrawlerController internal endpoints", () => {
  let app: INestApplication;
  const service = {
    ingestProducts: jest.fn().mockResolvedValue({ count: 1 }),
    ingestParts: jest.fn().mockResolvedValue({ count: 1 }),
    ingestCrawlTraces: jest.fn().mockResolvedValue({ count: 1 }),
    knownParts: jest.fn().mockResolvedValue(["https://brand.example/a"]),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          load: [() => ({ CRAWLER_INGEST_TOKEN: TOKEN })],
        }),
      ],
      controllers: [CrawlerController],
      providers: [
        { provide: CrawlerService, useValue: service },
        { provide: APP_PIPE, useValue: validationPipe },
      ],
    }).compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, "debug").mockImplementation();
  });

  it.each([
    ["/crawler/ingest", { items: [item] }, "ingestProducts"],
    ["/crawler/parts", { parts: [part] }, "ingestParts"],
    ["/crawler/trace", { traces: [trace] }, "ingestCrawlTraces"],
  ] as const)("%s takes a request with the crawler token", async (path, body, method) => {
    await request(app.getHttpServer())
      .post(path)
      .set("x-crawler-token", TOKEN)
      .send(body)
      .expect(201);
    expect(service[method]).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["/crawler/ingest", { items: [item] }],
    ["/crawler/parts", { parts: [part] }],
    ["/crawler/trace", { traces: [trace] }],
  ])("%s refuses a request without the token, before touching the service", async (path, body) => {
    await request(app.getHttpServer()).post(path).send(body).expect(403);
    await request(app.getHttpServer())
      .post(path)
      .set("x-crawler-token", "wrong")
      .send(body)
      .expect(403);
    expect(service.ingestProducts).not.toHaveBeenCalled();
    expect(service.ingestCrawlTraces).not.toHaveBeenCalled();
  });

  it("gives the pages of the saved parts to the crawler only", async () => {
    const get = () => request(app.getHttpServer()).get("/crawler/known");
    await get().expect(403);
    expect(service.knownParts).not.toHaveBeenCalled();
    await get().set("x-crawler-token", TOKEN).expect(200, ["https://brand.example/a"]);
  });

  it("still validates the payload of an authorized request", async () => {
    await request(app.getHttpServer())
      .post("/crawler/ingest")
      .set("x-crawler-token", TOKEN)
      .send({ items: [{ result: { name: "Part A" }, info: { url: "not a url" } }] })
      .expect(400);
    expect(service.ingestProducts).not.toHaveBeenCalled();
  });
});
