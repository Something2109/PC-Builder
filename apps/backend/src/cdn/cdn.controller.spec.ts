import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { EditorRoles } from "@pc-builder/shared/user";
import { ROLE_METADATA_KEY } from "src/utils/role/role.decorator";
import request from "supertest";

import { CdnController } from "./cdn.controller";
import { CdnService } from "./cdn.service";

describe("CdnController", () => {
  let app: INestApplication;
  const cdnService = {
    saveUpload: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CdnController],
      providers: [{ provide: CdnService, useValue: cdnService }],
    }).compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => jest.clearAllMocks());

  it("restricts uploads to editor roles", () => {
    expect(Reflect.getMetadata(ROLE_METADATA_KEY, CdnController.prototype.uploadFile)).toEqual(
      EditorRoles
    );
  });

  it("rejects requests without an uploaded file", async () => {
    const res = await request(app.getHttpServer()).post("/media/upload").expect(400);

    expect(res.body.message).toBe("No file uploaded");
    expect(cdnService.saveUpload).not.toHaveBeenCalled();
  });

  it("passes the uploaded file buffer to CdnService", async () => {
    const payload = Buffer.from("fake-image-bytes");
    cdnService.saveUpload.mockResolvedValue({ url: "/cdn/uploads/abc.webp" });

    await request(app.getHttpServer())
      .post("/media/upload")
      .attach("file", payload, "photo.png")
      .expect(201, { url: "/cdn/uploads/abc.webp" });

    expect(cdnService.saveUpload).toHaveBeenCalledTimes(1);
    expect(cdnService.saveUpload).toHaveBeenCalledWith(payload);
  });
});
