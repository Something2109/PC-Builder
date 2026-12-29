import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { AliasController } from "./alias.controller";
import { AliasService } from "./alias.service";

describe("AliasController", () => {
  let app: INestApplication;
  const service = {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    listLogs: jest.fn(),
    approveLog: jest.fn(),
    rejectLog: jest.fn(),
    learn: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AliasController],
      providers: [
        { provide: AliasService, useValue: service },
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

  it("requires ADMIN role on mutating and learner endpoints", () => {
    for (const handler of [
      AliasController.prototype.createAlias,
      AliasController.prototype.updateAlias,
      AliasController.prototype.deleteAlias,
      AliasController.prototype.listLogs,
      AliasController.prototype.approveLog,
      AliasController.prototype.rejectLog,
      AliasController.prototype.bulkLearn,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual([Roles.ADMIN]);
    }
  });

  it("lists aliases and fetches a single alias by numeric id", async () => {
    service.list.mockResolvedValue({ data: [], total: 0 });
    service.get.mockResolvedValue({ id: 5, alias: "cores" });

    await request(app.getHttpServer())
      .get("/alias?product=cpu&page=1")
      .expect(200, { data: [], total: 0 });
    expect(service.list).toHaveBeenCalledWith({ product: "cpu", page: "1" });

    await request(app.getHttpServer()).get("/alias/5").expect(200, { id: 5, alias: "cores" });
    expect(service.get).toHaveBeenCalledWith(5);

    await request(app.getHttpServer()).get("/alias/not-a-number").expect(400);
  });

  it("applies CreateAliasSchema defaults on POST /alias and rejects invalid payloads", async () => {
    service.create.mockResolvedValue({ id: 1 });

    await request(app.getHttpServer()).post("/alias").send({ product: "" }).expect(400);
    expect(service.create).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post("/alias")
      .send({ product: "cpu", attribute: "total_cores", alias: "corecount" })
      .expect(201, { id: 1 });

    expect(service.create).toHaveBeenCalledWith({
      product: "cpu",
      info: "",
      attribute: "total_cores",
      alias: "corecount",
      source: "manual",
      frequency: 1,
      confidence: 1.0,
    });
  });

  it("updates without injecting defaults on PUT /alias/:id and deletes with success response", async () => {
    service.update.mockResolvedValue({ id: 5, alias: "numcores" });
    service.delete.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .put("/alias/5")
      .send({ alias: "numcores" })
      .expect(200, { id: 5, alias: "numcores" });
    expect(service.update).toHaveBeenCalledWith(5, { alias: "numcores" });

    await request(app.getHttpServer()).delete("/alias/5").expect(200, { success: true });
    expect(service.delete).toHaveBeenCalledWith(5);

    await request(app.getHttpServer()).put("/alias/bad").send({ alias: "x" }).expect(400);
    await request(app.getHttpServer()).delete("/alias/bad").expect(400);
  });

  it("handles learner logs, approve/reject, and bulk learn endpoints", async () => {
    service.listLogs.mockResolvedValue({ data: [], total: 0 });
    service.approveLog.mockResolvedValue({ id: 7, status: "approved" });
    service.rejectLog.mockResolvedValue({ id: 8, status: "rejected" });
    service.learn.mockResolvedValue({ cpu_spec: { total_cores: ["cores"] } });

    await request(app.getHttpServer())
      .get("/alias/learner/logs?status=auto")
      .expect(200, { data: [], total: 0 });
    expect(service.listLogs).toHaveBeenCalledWith({ status: "auto" });

    await request(app.getHttpServer())
      .post("/alias/learner/logs/7/approve")
      .expect(201, { success: true, log: { id: 7, status: "approved" } });
    await request(app.getHttpServer())
      .post("/alias/learner/logs/8/reject")
      .expect(201, { success: true, log: { id: 8, status: "rejected" } });
    await request(app.getHttpServer()).post("/alias/learner/logs/bad/approve").expect(400);

    await request(app.getHttpServer())
      .post("/alias/learner/learn")
      .send({ rawRecords: [], product: "cpu" })
      .expect(400);

    await request(app.getHttpServer())
      .post("/alias/learner/learn")
      .send({ rawRecords: [{ Cores: "8" }], product: "cpu" })
      .expect(201, { success: true, newlyLearned: { cpu_spec: { total_cores: ["cores"] } } });
    expect(service.learn).toHaveBeenCalledWith({
      rawRecords: [{ Cores: "8" }],
      product: "cpu",
      minCount: 5,
    });
  });
});
