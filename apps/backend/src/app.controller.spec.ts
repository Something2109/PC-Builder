import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";

import { AppController } from "./app.controller";

describe("AppController", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app.close());

  it("returns ok status with a current ISO timestamp on GET /health", async () => {
    const before = Date.now();
    const res = await request(app.getHttpServer()).get("/health").expect(200);
    const after = Date.now();

    expect(res.body.status).toBe("ok");
    expect(typeof res.body.timestamp).toBe("string");
    const parsed = Date.parse(res.body.timestamp);
    expect(parsed).toBeGreaterThanOrEqual(before);
    expect(parsed).toBeLessThanOrEqual(after);
    expect(new Date(parsed).toISOString()).toBe(res.body.timestamp);
  });
});
