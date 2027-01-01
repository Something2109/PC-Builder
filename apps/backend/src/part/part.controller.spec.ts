import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Products } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { PART_INTERFACE } from "./interface/part.interface";
import { PartController } from "./part.controller";

const validPart = {
  name: "Ryzen 5 5600X",
  code_name: "100-100000065BOX",
  part: Products.CPU,
  brand: "AMD",
};

describe("PartController", () => {
  let app: INestApplication;
  const service = {
    filter: jest.fn(),
    list: jest.fn(),
    create: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [PartController],
      providers: [
        { provide: PART_INTERFACE, useValue: service },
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
      PartController.prototype.createPart,
      PartController.prototype.createPartsBulk,
      PartController.prototype.setPart,
      PartController.prototype.deletePart,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual([Roles.ADMIN]);
    }
  });

  it("serves filter endpoints and validates the product param", async () => {
    service.filter.mockResolvedValue({});

    await request(app.getHttpServer()).get("/part/filter?brand=1").expect(200, {});
    expect(service.filter).toHaveBeenLastCalledWith({ brand: "1" });

    await request(app.getHttpServer()).get("/part/filter/cpu?socket=AM4").expect(200, {});
    expect(service.filter).toHaveBeenLastCalledWith({ socket: "AM4" }, Products.CPU);

    await request(app.getHttpServer()).get("/part/filter/cpu/socket?brand=1").expect(200, {});
    expect(service.filter).toHaveBeenLastCalledWith({ brand: "1" }, Products.CPU, "socket");

    await request(app.getHttpServer()).get("/part/filter/unknown").expect(404);
  });

  it("lists all parts or parts of a specific product", async () => {
    service.list.mockResolvedValue({ total: 1, list: [] });

    await request(app.getHttpServer()).get("/part?page=2").expect(200, { total: 1, list: [] });
    expect(service.list).toHaveBeenLastCalledWith({ page: "2" });

    await request(app.getHttpServer())
      .get("/part/cpu?limit=10")
      .expect(200, { total: 1, list: [] });
    expect(service.list).toHaveBeenLastCalledWith({ limit: "10" }, Products.CPU);

    await request(app.getHttpServer()).get("/part/unknown").expect(404);
  });

  it("creates a single part after validating Part.DTO", async () => {
    service.create.mockResolvedValue({ id: "p1", ...validPart });

    await request(app.getHttpServer()).post("/part/cpu").send({ name: "Missing code" }).expect(400);
    expect(service.create).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post("/part/cpu")
      .send(validPart)
      .expect(201, { id: "p1", ...validPart });
    expect(service.create).toHaveBeenCalledWith(Products.CPU, validPart);
  });

  it("rejects non-array and empty bulk payloads", async () => {
    const nonArray = await request(app.getHttpServer())
      .post("/part/cpu/bulk")
      .send(validPart)
      .expect(400);
    expect(nonArray.body.message).toBe("Request body must be an array of parts");

    const empty = await request(app.getHttpServer()).post("/part/cpu/bulk").send([]).expect(400);
    expect(empty.body.message).toBe("At least one part is required");

    expect(service.create).not.toHaveBeenCalled();
  });

  it("processes bulk parts and collects schema and service errors separately", async () => {
    const secondValid = { name: "Ryzen 7 5800X", code_name: "100-100000063WOF" };
    service.create
      .mockResolvedValueOnce({ id: "p1", name: validPart.name })
      .mockRejectedValueOnce(new Error("duplicate code_name"));

    const res = await request(app.getHttpServer())
      .post("/part/cpu/bulk")
      .send([validPart, { name: "Invalid" }, secondValid])
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.importedCount).toBe(1);
    expect(res.body.failedCount).toBe(2);
    expect(res.body.imported).toEqual([{ index: 0, id: "p1", name: validPart.name }]);
    expect(res.body.failed[0]).toMatchObject({ index: 1, data: { name: "Invalid" } });
    expect(Array.isArray(res.body.failed[0].error)).toBe(true);
    expect(res.body.failed[1]).toEqual({
      index: 2,
      data: secondValid,
      error: "duplicate code_name",
    });
  });

  it("gets, updates, and deletes a part or returns 404 when missing", async () => {
    service.get.mockResolvedValueOnce({ id: "p1" }).mockResolvedValueOnce(null);
    service.set.mockResolvedValueOnce({ id: "p1", name: "Updated" }).mockResolvedValueOnce(null);
    service.delete.mockResolvedValueOnce({ id: "p1" }).mockResolvedValueOnce(null);

    await request(app.getHttpServer()).get("/part/cpu/p1").expect(200, { id: "p1" });
    await request(app.getHttpServer()).get("/part/cpu/missing").expect(404);

    await request(app.getHttpServer())
      .post("/part/cpu/p1")
      .send({ name: "Updated" })
      .expect(201, { id: "p1", name: "Updated" });
    expect(service.set).toHaveBeenCalledWith("p1", Products.CPU, { name: "Updated" });
    await request(app.getHttpServer()).post("/part/cpu/missing").send({ name: "X" }).expect(404);

    await request(app.getHttpServer()).delete("/part/cpu/p1").expect(200, { id: "p1" });
    await request(app.getHttpServer()).delete("/part/cpu/missing").expect(404);
  });
});
