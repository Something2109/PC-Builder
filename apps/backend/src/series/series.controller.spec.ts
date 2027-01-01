import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { SeriesController } from "./series.controller";
import { SeriesService } from "./series.service";

describe("SeriesController", () => {
  let app: INestApplication;
  const seriesService = {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [SeriesController],
      providers: [
        { provide: SeriesService, useValue: seriesService },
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

  it("requires ADMIN role on mutating endpoints", () => {
    for (const handler of [
      SeriesController.prototype.create,
      SeriesController.prototype.update,
      SeriesController.prototype.delete,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual([Roles.ADMIN]);
    }
  });

  it("parses page options and brandId on GET /series", async () => {
    seriesService.list.mockResolvedValue([]);

    await request(app.getHttpServer()).get("/series?page=3&limit=20&brandId=7").expect(200, []);
    expect(seriesService.list).toHaveBeenLastCalledWith({ page: 3, limit: 20 }, 7);

    await request(app.getHttpServer()).get("/series?brandId=4&brandId=9").expect(200, []);
    expect(seriesService.list).toHaveBeenLastCalledWith({ page: 1, limit: 50 }, 4);

    await request(app.getHttpServer()).get("/series?brandId=abc").expect(200, []);
    expect(seriesService.list).toHaveBeenLastCalledWith({ page: 1, limit: 50 }, undefined);
  });

  it("handles GET, PUT, and DELETE /series/:id and rejects invalid ids", async () => {
    seriesService.get.mockResolvedValue({ id: 10, name: "Ryzen 5000", brandId: 1 });
    seriesService.update.mockResolvedValue({ id: 10, name: "Ryzen 7000", brandId: 1 });
    seriesService.delete.mockResolvedValue({ success: true });

    await request(app.getHttpServer())
      .get("/series/10")
      .expect(200, { id: 10, name: "Ryzen 5000", brandId: 1 });
    await request(app.getHttpServer())
      .put("/series/10")
      .send({ name: "Ryzen 7000" })
      .expect(200, { id: 10, name: "Ryzen 7000", brandId: 1 });
    await request(app.getHttpServer()).delete("/series/10").expect(200, { success: true });

    await request(app.getHttpServer()).get("/series/invalid").expect(400);
    await request(app.getHttpServer()).put("/series/invalid").send({ name: "X" }).expect(400);
    await request(app.getHttpServer()).delete("/series/invalid").expect(400);
  });

  it("validates create payloads on POST /series", async () => {
    seriesService.create.mockResolvedValue({ id: 12, name: "Core Ultra", brandId: 2 });

    await request(app.getHttpServer()).post("/series").send({ name: "", brandId: -1 }).expect(400);
    expect(seriesService.create).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post("/series")
      .send({ name: "Core Ultra", brandId: 2 })
      .expect(201, { id: 12, name: "Core Ultra", brandId: 2 });
    expect(seriesService.create).toHaveBeenCalledWith({ name: "Core Ultra", brandId: 2 });
  });
});
