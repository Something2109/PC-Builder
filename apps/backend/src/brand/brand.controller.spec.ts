import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Roles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { BrandController } from "./brand.controller";
import { BrandService } from "./brand.service";

describe("BrandController", () => {
  let app: INestApplication;
  const brandService = {
    list: jest.fn(),
    catalog: jest.fn(),
    catalogBrand: jest.fn(),
    catalogSeries: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BrandController],
      providers: [
        { provide: BrandService, useValue: brandService },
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
      BrandController.prototype.create,
      BrandController.prototype.update,
      BrandController.prototype.delete,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual([Roles.ADMIN]);
    }
  });

  it("parses pagination and sort options for GET /brand", async () => {
    brandService.list.mockResolvedValue([{ id: 1, name: "AMD" }]);

    await request(app.getHttpServer())
      .get("/brand?page=2&limit=10&sort_key=name&sort_order=DESC")
      .expect(200, [{ id: 1, name: "AMD" }]);

    expect(brandService.list).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      sort_key: "name",
      sort_order: "desc",
    });
  });

  it("routes catalog endpoints before :id", async () => {
    brandService.catalog.mockResolvedValue([{ id: 1, slug: "amd" }]);
    brandService.catalogBrand.mockResolvedValue({ id: 1, slug: "amd", series: [] });
    brandService.catalogSeries.mockResolvedValue({ id: 10, slug: "ryzen-5000" });

    await request(app.getHttpServer())
      .get("/brand/catalog")
      .expect(200, [{ id: 1, slug: "amd" }]);
    await request(app.getHttpServer())
      .get("/brand/catalog/amd")
      .expect(200, { id: 1, slug: "amd", series: [] });
    await request(app.getHttpServer())
      .get("/brand/catalog/amd/series/ryzen-5000")
      .expect(200, { id: 10, slug: "ryzen-5000" });

    expect(brandService.get).not.toHaveBeenCalled();
    expect(brandService.catalogSeries).toHaveBeenCalledWith("amd", "ryzen-5000");
  });

  it("parses numeric id on GET, PUT, and DELETE /brand/:id and rejects non-integers", async () => {
    brandService.get.mockResolvedValue({ id: 3, name: "ASUS" });
    brandService.update.mockResolvedValue({ id: 3, name: "ASUS ROG" });
    brandService.delete.mockResolvedValue({ success: true });

    await request(app.getHttpServer()).get("/brand/3").expect(200, { id: 3, name: "ASUS" });
    await request(app.getHttpServer())
      .put("/brand/3")
      .send({ name: "ASUS ROG" })
      .expect(200, { id: 3, name: "ASUS ROG" });
    await request(app.getHttpServer()).delete("/brand/3").expect(200, { success: true });

    await request(app.getHttpServer()).get("/brand/not-an-id").expect(400);
    await request(app.getHttpServer()).put("/brand/not-an-id").send({ name: "X" }).expect(400);
    await request(app.getHttpServer()).delete("/brand/not-an-id").expect(400);
  });

  it("validates brand payloads on POST /brand", async () => {
    brandService.create.mockResolvedValue({ id: 5, name: "MSI", logo_url: null });

    await request(app.getHttpServer())
      .post("/brand")
      .send({ name: "", logo_url: "not-a-url" })
      .expect(400);
    expect(brandService.create).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .post("/brand")
      .send({ name: "MSI", logo_url: null })
      .expect(201, { id: 5, name: "MSI", logo_url: null });
    expect(brandService.create).toHaveBeenCalledWith({ name: "MSI", logo_url: null });
  });
});
