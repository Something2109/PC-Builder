import { Body, Controller, Get, Logger, Module, Post } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { z } from "zod";

import { setupApp } from "./app.setup";
import { validationPipe } from "./utils/validation.pipe";

const Dto = z.object({
  name: z.string().trim().min(1, "Give a name."),
  sizes: z.array(z.coerce.number("Not a number.")).default([]),
});

@Controller()
class TestController {
  @Get("read")
  read() {
    return { read: true };
  }

  @Post(["write", "auth/login"])
  write() {
    return { written: true };
  }

  @Post("checked")
  checked(@Body({ schema: Dto }) body: z.output<typeof Dto>) {
    return body;
  }

  @Post("unchecked")
  unchecked(@Body() body: unknown) {
    return body;
  }
}

@Module({
  controllers: [TestController],
  providers: [{ provide: APP_PIPE, useValue: validationPipe }],
})
class TestModule {}

describe("setupApp", () => {
  const FRONTEND = "https://pc.example";
  let app: NestExpressApplication;

  beforeAll(async () => {
    const logged = jest.spyOn(Logger.prototype, "log").mockImplementation();
    logged.mockName("log");
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
    jest.spyOn(Logger.prototype, "debug").mockImplementation();

    const module = await Test.createTestingModule({ imports: [TestModule] }).compile();
    app = module.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app, { frontendUrl: FRONTEND });
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  const post = (path: string, headers: Record<string, string> = {}, body: object = {}) =>
    request(app.getHttpServer()).post(`/api/${path}`).set(headers).send(body);

  describe("forged requests", () => {
    it.each(["write", "auth/login"])("refuses the ones of another site to %s", async (path) => {
      await post(path, { "sec-fetch-site": "cross-site", origin: "https://evil.example" }).expect(
        403
      );
      // Another subdomain is not trusted either
      await post(path, { "sec-fetch-site": "same-site", origin: "https://x.pc.example" }).expect(
        403
      );
    });

    it("refuses them from a browser which only tells the origin", async () => {
      await post("write", { origin: "https://evil.example" }).expect(403);
      await post("write", { origin: "null" }).expect(403);
      await post("write", { origin: "http://home.lan:3000", host: "home.lan:3000" }).expect(201);
    });

    it("takes the ones of the site itself", async () => {
      await post("write", { "sec-fetch-site": "same-origin" }).expect(201);
    });

    it("takes the ones of the frontend when it is on another address", async () => {
      await post("write", { "sec-fetch-site": "same-site", origin: FRONTEND }).expect(201);
    });

    it("takes the ones of the other services, which are not browsers", async () => {
      await post("write").expect(201);
    });

    it("lets everybody read", async () => {
      await request(app.getHttpServer())
        .get("/api/read")
        .set("sec-fetch-site", "cross-site")
        .expect(200);
    });

    it("logs the refused ones", async () => {
      const warn = jest.spyOn(Logger.prototype, "warn").mockClear();
      await post("write", { "sec-fetch-site": "cross-site" }).expect(403);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("/api/write 403"));
    });
  });

  describe("the values with a schema", () => {
    it("gives the handler what the schema returns", async () => {
      const response = await post("checked", {}, { name: " Case ", sizes: ["1", 2], other: 1 });
      expect(response.status).toBe(201);
      expect(response.body).toEqual({ name: "Case", sizes: [1, 2] });
    });

    it("answers the first message of each field, at its place", async () => {
      const response = await post("checked", {}, { name: "", sizes: [1, "x"] });
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ name: "Give a name.", sizes: { 1: "Not a number." } });
    });

    it("answers a message for a body of another type", async () => {
      const response = await post("checked", {}, []);
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ statusCode: 400, message: expect.any(String) });
    });

    it("leaves the values without a schema as they are", async () => {
      await post("unchecked", {}, { any: " thing " }).expect(201, { any: " thing " });
    });
  });
});
