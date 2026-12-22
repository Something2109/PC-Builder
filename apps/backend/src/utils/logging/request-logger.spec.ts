import { Logger } from "@nestjs/common";
import express from "express";
import request from "supertest";

import { requestLogger } from "./request-logger";

describe("requestLogger", () => {
  const app = express();
  app.use(requestLogger);
  app.get("/api/health", (_, res) => res.send("ok"));
  app.get("/api/ok", (_, res) => res.send("ok"));
  app.post("/api/refused", (_, res) => res.status(403).end());
  app.get("/api/broken", (_, res) => res.status(500).end());

  let log: jest.SpyInstance, warn: jest.SpyInstance, error: jest.SpyInstance;
  beforeEach(() => {
    log = jest.spyOn(Logger.prototype, "log").mockImplementation();
    warn = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    error = jest.spyOn(Logger.prototype, "error").mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it("logs a successful request with method, path, status and duration", async () => {
    await request(app).get("/api/ok");
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^GET \/api\/ok 200 \d+(\.\d)?ms$/));
  });

  it("leaves the query string out", async () => {
    await request(app).get("/api/ok?token=SECRET");
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).not.toContain("SECRET");
  });

  it("logs client errors as warnings and server errors as errors", async () => {
    await request(app).post("/api/refused");
    await request(app).get("/api/broken");
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^POST \/api\/refused 403 /));
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/^GET \/api\/broken 500 /));
  });

  it("does not log health checks", async () => {
    await request(app).get("/api/health");
    expect(log).not.toHaveBeenCalled();
  });
});
