import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Session, Tokens } from "@pc-builder/shared/API";
import { SampleUse } from "@pc-builder/shared/build/saved";
import { Roles } from "@pc-builder/shared/user";
import { NextFunction, Request, Response } from "express";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { SavedBuildController } from "./saved-build.controller";
import { SavedBuildService } from "./saved-build.service";

const USER_ID = "user-123";
const BUILD_ID = "11111111-1111-4111-8111-111111111111";
const PART_ID = "22222222-2222-4222-8222-222222222222";

const session: Session = {
  type: Tokens.ACCESS,
  sub: { id: USER_ID, username: "testuser1", role: Roles.USER },
};

describe("SavedBuildController", () => {
  let app: INestApplication;
  const service = {
    listSamples: jest.fn(),
    getShared: jest.fn(),
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    share: jest.fn(),
    publish: jest.fn(),
    unpublish: jest.fn(),
    unshare: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [SavedBuildController],
      providers: [
        { provide: SavedBuildService, useValue: service },
        { provide: APP_PIPE, useValue: validationPipe },
      ],
    }).compile();

    app = module.createNestApplication({ logger: false });
    app.use((req: Request & { session?: Session }, _res: Response, next: NextFunction) => {
      req.session = session;
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, "debug").mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it("configures public, signed-in, and admin role metadata", () => {
    expect(
      Reflect.getMetadata(ROLE_METADATA_KEY, SavedBuildController.prototype.listSamples)
    ).toBeUndefined();
    expect(
      Reflect.getMetadata(ROLE_METADATA_KEY, SavedBuildController.prototype.getShared)
    ).toBeUndefined();

    for (const handler of [
      SavedBuildController.prototype.list,
      SavedBuildController.prototype.get,
      SavedBuildController.prototype.create,
      SavedBuildController.prototype.update,
      SavedBuildController.prototype.delete,
      SavedBuildController.prototype.share,
      SavedBuildController.prototype.unshare,
    ]) {
      expect(Reflect.getMetadata(ROLE_METADATA_KEY, handler)).toEqual(Object.values(Roles));
    }

    expect(Reflect.getMetadata(ROLE_METADATA_KEY, SavedBuildController.prototype.publish)).toEqual([
      Roles.ADMIN,
    ]);
    expect(
      Reflect.getMetadata(ROLE_METADATA_KEY, SavedBuildController.prototype.unpublish)
    ).toEqual([Roles.ADMIN]);
  });

  it("serves public sample and shared build endpoints", async () => {
    service.listSamples.mockResolvedValue([{ name: "Starter" }]);
    service.getShared.mockResolvedValue({ name: "Shared" });

    await request(app.getHttpServer())
      .get("/saved-build/samples")
      .expect(200, [{ name: "Starter" }]);
    await request(app.getHttpServer())
      .get("/saved-build/shared/share-token")
      .expect(200, { name: "Shared" });

    expect(service.getShared).toHaveBeenCalledWith("share-token");
  });

  it("lists, fetches, creates, and updates builds for the current user", async () => {
    const body = { name: "  Gaming Rig  ", parts: { cpu: PART_ID } };
    service.list.mockResolvedValue([]);
    service.get.mockResolvedValue({ id: BUILD_ID, name: "Gaming Rig" });
    service.create.mockResolvedValue({ id: BUILD_ID, name: "Gaming Rig" });
    service.update.mockResolvedValue({ id: BUILD_ID, name: "Renamed" });

    await request(app.getHttpServer()).get("/saved-build").expect(200, []);
    expect(service.list).toHaveBeenCalledWith(USER_ID);

    await request(app.getHttpServer())
      .get(`/saved-build/${BUILD_ID}`)
      .expect(200, { id: BUILD_ID, name: "Gaming Rig" });
    expect(service.get).toHaveBeenCalledWith(USER_ID, BUILD_ID);

    await request(app.getHttpServer())
      .post("/saved-build")
      .send(body)
      .expect(201, { id: BUILD_ID, name: "Gaming Rig" });
    expect(service.create).toHaveBeenCalledWith(USER_ID, {
      name: "Gaming Rig",
      parts: { cpu: PART_ID },
    });

    await request(app.getHttpServer())
      .post("/saved-build")
      .send({ name: "Empty", parts: {} })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/saved-build/${BUILD_ID}`)
      .send({ name: "Renamed" })
      .expect(200, { id: BUILD_ID, name: "Renamed" });
    expect(service.update).toHaveBeenCalledWith(USER_ID, BUILD_ID, { name: "Renamed" });
  });

  it("returns 404 from IdPipe on invalid UUIDs for all :id endpoints", async () => {
    await request(app.getHttpServer()).get("/saved-build/not-a-uuid").expect(404);
    await request(app.getHttpServer())
      .put("/saved-build/not-a-uuid")
      .send({ name: "X" })
      .expect(404);
    await request(app.getHttpServer()).delete("/saved-build/not-a-uuid").expect(404);
    await request(app.getHttpServer()).post("/saved-build/not-a-uuid/share").expect(404);
    await request(app.getHttpServer())
      .post("/saved-build/not-a-uuid/sample")
      .send({ use: SampleUse.GAMING })
      .expect(404);
    await request(app.getHttpServer()).delete("/saved-build/not-a-uuid/sample").expect(404);
    await request(app.getHttpServer()).delete("/saved-build/not-a-uuid/share").expect(404);

    for (const method of [
      service.get,
      service.update,
      service.delete,
      service.share,
      service.publish,
      service.unpublish,
      service.unshare,
    ]) {
      expect(method).not.toHaveBeenCalled();
    }
  });

  it("delegates delete, share, and unshare with valid UUIDs", async () => {
    service.delete.mockResolvedValue(undefined);
    service.share.mockResolvedValue({ shareId: "abc" });
    service.unshare.mockResolvedValue({ shareId: null });

    await request(app.getHttpServer())
      .delete(`/saved-build/${BUILD_ID}`)
      .expect(200, { success: true });
    expect(service.delete).toHaveBeenCalledWith(USER_ID, BUILD_ID);

    await request(app.getHttpServer())
      .post(`/saved-build/${BUILD_ID}/share`)
      .expect(201, { shareId: "abc" });
    expect(service.share).toHaveBeenCalledWith(USER_ID, BUILD_ID);

    await request(app.getHttpServer())
      .delete(`/saved-build/${BUILD_ID}/share`)
      .expect(200, { shareId: null });
    expect(service.unshare).toHaveBeenCalledWith(USER_ID, BUILD_ID);
  });

  it("validates sample publication and delegates publish/unpublish", async () => {
    service.publish.mockResolvedValue({ sample: SampleUse.GAMING });
    service.unpublish.mockResolvedValue({ sample: null });

    await request(app.getHttpServer())
      .post(`/saved-build/${BUILD_ID}/sample`)
      .send({ use: "invalid" })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/saved-build/${BUILD_ID}/sample`)
      .send({ use: SampleUse.GAMING })
      .expect(201, { sample: SampleUse.GAMING });
    expect(service.publish).toHaveBeenCalledWith(USER_ID, BUILD_ID, SampleUse.GAMING);

    await request(app.getHttpServer())
      .delete(`/saved-build/${BUILD_ID}/sample`)
      .expect(200, { sample: null });
    expect(service.unpublish).toHaveBeenCalledWith(USER_ID, BUILD_ID);
  });
});
