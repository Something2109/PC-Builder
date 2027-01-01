import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { RetailController } from "./retail.controller";
import { RetailService } from "./retail.service";

const PART_1 = "11111111-1111-4111-8111-111111111111";
const PART_2 = "22222222-2222-4222-8222-222222222222";

describe("RetailController", () => {
  let app: INestApplication;
  const service = {
    offers: jest.fn(),
    history: jest.fn(),
    shops: jest.fn(),
    shopParts: jest.fn(),
    list: jest.fn(),
    decide: jest.fn(),
    import: jest.fn(),
    rematch: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [RetailController],
      providers: [
        { provide: RetailService, useValue: service },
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
  afterEach(() => jest.restoreAllMocks());

  it("requires ADMIN role on admin endpoints only", () => {
    for (const handler of [
      RetailController.prototype.list,
      RetailController.prototype.decide,
      RetailController.prototype.import,
      RetailController.prototype.rematch,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual([Roles.ADMIN]);
    }
    for (const handler of [
      RetailController.prototype.offers,
      RetailController.prototype.history,
      RetailController.prototype.shops,
      RetailController.prototype.shopParts,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toBeUndefined();
    }
  });

  it("deduplicates part ids for GET /retail/offers and rejects invalid ids", async () => {
    service.offers.mockResolvedValue({ [PART_1]: [] });

    await request(app.getHttpServer())
      .get(`/retail/offers?parts=${PART_1},${PART_2},${PART_1}`)
      .expect(200, { [PART_1]: [] });
    expect(service.offers).toHaveBeenCalledWith([PART_1, PART_2]);

    await request(app.getHttpServer()).get("/retail/offers?parts=not-a-uuid").expect(400);
    await request(app.getHttpServer()).get("/retail/offers").expect(400);
  });

  it("validates part id for GET /retail/history", async () => {
    service.history.mockResolvedValue([]);

    await request(app.getHttpServer()).get(`/retail/history?part=${PART_1}`).expect(200, []);
    expect(service.history).toHaveBeenCalledWith(PART_1);

    await request(app.getHttpServer()).get("/retail/history?part=bad").expect(400);
  });

  it("serves shops and validates optional part filter on GET /retail/shops/:shop", async () => {
    service.shops.mockResolvedValue([{ id: "gearvn" }]);
    service.shopParts.mockResolvedValue({ data: [], total: 0 });

    await request(app.getHttpServer())
      .get("/retail/shops")
      .expect(200, [{ id: "gearvn" }]);
    await request(app.getHttpServer())
      .get("/retail/shops/gearvn?part=cpu&page=2")
      .expect(200, { data: [], total: 0 });
    expect(service.shopParts).toHaveBeenCalledWith("gearvn", { part: "cpu", page: "2" }, "cpu");

    await request(app.getHttpServer()).get("/retail/shops/gearvn?part=invalid").expect(400);
  });

  it("passes validated query and raw params on GET /retail", async () => {
    service.list.mockResolvedValue({ data: [], total: 0 });

    await request(app.getHttpServer())
      .get("/retail?status=review&product=cpu&name=ryzen")
      .expect(200, { data: [], total: 0 });
    expect(service.list).toHaveBeenCalledWith(
      { status: "review", product: "cpu", name: "ryzen" },
      { status: "review", product: "cpu", name: "ryzen" }
    );
  });

  it("returns 204 on POST /retail/decision and rejects invalid bodies", async () => {
    service.decide.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .post("/retail/decision")
      .send({ link: "https://shop.example/p/1", partId: PART_1 })
      .expect(204);
    expect(service.decide).toHaveBeenCalledWith({
      link: "https://shop.example/p/1",
      partId: PART_1,
    });

    await request(app.getHttpServer())
      .post("/retail/decision")
      .send({ link: "https://shop.example/p/2", partId: null })
      .expect(204);

    await request(app.getHttpServer())
      .post("/retail/decision")
      .send({ link: "not-a-url", partId: "bad-id" })
      .expect(400);
  });

  it("validates imported retail items and handles rematch with status 200", async () => {
    const item = {
      product: "cpu",
      name: "Ryzen 5 5600X",
      price: 3500000,
      link: "https://shop.example/ryzen-5-5600x",
      availability: true,
    };
    service.import.mockResolvedValue({
      matched: 1,
      review: 0,
      unmatched: 0,
      approved: 0,
      rejected: 0,
    });
    service.rematch.mockResolvedValue({
      matched: 1,
      review: 0,
      unmatched: 0,
      approved: 0,
      rejected: 0,
    });

    await request(app.getHttpServer())
      .post("/retail/import")
      .send({ items: [{ ...item, link: "javascript:alert(1)" }] })
      .expect(400);
    await request(app.getHttpServer()).post("/retail/import").send({ items: [] }).expect(400);
    expect(service.import).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post("/retail/import")
      .send({ items: [item] })
      .expect(200);
    expect(service.import).toHaveBeenCalledWith([item]);

    await request(app.getHttpServer()).post("/retail/rematch").expect(200);
    expect(service.rematch).toHaveBeenCalledTimes(1);
  });
});
