import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Products } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import request from "supertest";

import { MapperController } from "./mapper.controller";
import { MapperService } from "./mapper.service";

describe("MapperController", () => {
  let app: INestApplication;
  const mapperService = {
    safeMapRawPart: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [MapperController],
      providers: [{ provide: MapperService, useValue: mapperService }],
    }).compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => jest.clearAllMocks());

  it("requires ADMIN role on mapPart", () => {
    expect(Reflect.getMetadata(ROLE_METADATA_KEY, MapperController.prototype.mapPart)).toEqual([
      Roles.ADMIN,
    ]);
  });

  it("returns 404 for an unknown product", async () => {
    await request(app.getHttpServer())
      .post("/mapper/map/unknown")
      .send({ name: "Part A" })
      .expect(404);

    expect(mapperService.safeMapRawPart).not.toHaveBeenCalled();
  });

  it("rejects an empty array with 400", async () => {
    const res = await request(app.getHttpServer()).post("/mapper/map/cpu").send([]).expect(400);

    expect(res.body.message).toBe("At least one raw record is required");
    expect(mapperService.safeMapRawPart).not.toHaveBeenCalled();
  });

  it("wraps a single raw object and forwards fallbackBrand", async () => {
    const mappings = { basic: [], info: [] };
    mapperService.safeMapRawPart.mockResolvedValue({
      success: true,
      data: { name: "Part A", code_name: "Part A" },
      parsed: { name: "Part A" },
      mappings,
    });

    await request(app.getHttpServer())
      .post("/mapper/map/cpu?fallbackBrand=Intel")
      .send({ name: "Part A" })
      .expect(201, {
        success: true,
        mappedCount: 1,
        failedCount: 0,
        mapped: [
          {
            index: 0,
            data: { name: "Part A", code_name: "Part A" },
            parsed: { name: "Part A" },
            mappings,
          },
        ],
        failed: [],
      });

    expect(mapperService.safeMapRawPart).toHaveBeenCalledWith(
      { name: "Part A" },
      Products.CPU,
      "Intel"
    );
  });

  it("splits mixed batch results into mapped and failed arrays with original indices", async () => {
    const mappings = { basic: [], info: [] };
    mapperService.safeMapRawPart
      .mockResolvedValueOnce({
        success: true,
        data: { name: "OK", code_name: "OK" },
        parsed: { name: "OK" },
        mappings,
      })
      .mockResolvedValueOnce({
        success: false,
        error: { name: "Required" },
        parsed: {},
        mappings,
      });

    await request(app.getHttpServer())
      .post("/mapper/map/cpu")
      .send([{ name: "OK" }, {}])
      .expect(201, {
        success: true,
        mappedCount: 1,
        failedCount: 1,
        mapped: [
          {
            index: 0,
            data: { name: "OK", code_name: "OK" },
            parsed: { name: "OK" },
            mappings,
          },
        ],
        failed: [
          {
            index: 1,
            raw: {},
            error: { name: "Required" },
            parsed: {},
            mappings,
          },
        ],
      });
  });
});
