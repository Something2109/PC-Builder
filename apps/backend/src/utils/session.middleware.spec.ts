import { JwtService } from "@nestjs/jwt";
import { Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";
import { Request, Response } from "express";

import { SessionExtractionMiddleware } from "./session.middleware";

describe("SessionExtractionMiddleware", () => {
  const jwt = new JwtService({ secret: "test-secret" });
  const middleware = new SessionExtractionMiddleware(jwt);
  const payload = { type: Tokens.ACCESS, sub: { username: "user", role: Roles.ADMIN } };

  async function run(cookie?: string) {
    const request = {
      cookies: cookie === undefined ? {} : { [Tokens.ACCESS]: cookie },
    } as Request & {
      session?: unknown;
    };
    const next = jest.fn();

    await middleware.use(request as never, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    return request.session;
  }

  it("saves the payload of a valid bearer token", async () => {
    const token = await jwt.signAsync(payload);

    await expect(run(`Bearer ${token}`)).resolves.toMatchObject(payload);
  });

  it("leaves the request anonymous without a cookie", async () => {
    await expect(run()).resolves.toBeUndefined();
  });

  it("ignores a token signed with another secret", async () => {
    const token = await new JwtService({ secret: "other" }).signAsync(payload);

    await expect(run(`Bearer ${token}`)).resolves.toBeUndefined();
  });

  it("ignores an expired token", async () => {
    const token = await jwt.signAsync(payload, { expiresIn: -10 });

    await expect(run(`Bearer ${token}`)).resolves.toBeUndefined();
  });

  it("ignores a token without the Bearer scheme", async () => {
    const token = await jwt.signAsync(payload);

    await expect(run(token)).resolves.toBeUndefined();
  });
});
