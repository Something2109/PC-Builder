import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Products } from "@pc-builder/shared/part";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { BuildController } from "./build.controller";
import { BuildService } from "./build.service";

describe("BuildController", () => {
  let app: INestApplication;
  const service = {
    getPartDetails: jest.fn(),
    validate: jest.fn(),
    getSuitablePart: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BuildController],
      providers: [
        { provide: BuildService, useValue: service },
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

  it("passes the build list to getPartDetails on POST /build", async () => {
    const buildList = { cpu: "cpu-1", ram: ["ram-1", "ram-2"] };
    service.getPartDetails.mockResolvedValue({ cpu: { id: "cpu-1" } });

    await request(app.getHttpServer())
      .post("/build")
      .send(buildList)
      .expect(201, { cpu: { id: "cpu-1" } });

    expect(service.getPartDetails).toHaveBeenCalledWith(buildList);
  });

  it("routes POST /build/validate to validate rather than :product", async () => {
    const buildList = { cpu: "cpu-1" };
    service.validate.mockResolvedValue({ issues: [] });

    await request(app.getHttpServer())
      .post("/build/validate")
      .send(buildList)
      .expect(201, { issues: [] });

    expect(service.validate).toHaveBeenCalledWith(buildList);
    expect(service.getSuitablePart).not.toHaveBeenCalled();
  });

  it("passes product, build list, and query params to getSuitablePart on POST /build/:product", async () => {
    const buildList = { cpu: "cpu-1" };
    service.getSuitablePart.mockResolvedValue({ total: 1, list: [] });

    await request(app.getHttpServer())
      .post("/build/mainboard?page=2&limit=10")
      .send(buildList)
      .expect(201, { total: 1, list: [] });

    expect(service.getSuitablePart).toHaveBeenCalledWith(Products.MAIN, buildList, {
      page: "2",
      limit: "10",
    });
  });

  it("defaults buildList to an empty object on POST /build/:product without a body", async () => {
    service.getSuitablePart.mockResolvedValue({ total: 0, list: [] });

    await request(app.getHttpServer()).post("/build/cpu").expect(201, { total: 0, list: [] });

    expect(service.getSuitablePart).toHaveBeenCalledWith(Products.CPU, {}, {});
  });

  it("returns 404 for an unknown product and 400 for an invalid build payload", async () => {
    await request(app.getHttpServer()).post("/build/unknown").send({}).expect(404);
    await request(app.getHttpServer()).post("/build").send({ cpu: 123 }).expect(400);
    await request(app.getHttpServer())
      .post("/build/validate")
      .send({ ram: "not-array" })
      .expect(400);

    expect(service.getPartDetails).not.toHaveBeenCalled();
    expect(service.validate).not.toHaveBeenCalled();
    expect(service.getSuitablePart).not.toHaveBeenCalled();
  });
});
