import { ExecutionContext, ForbiddenException, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Env } from "src/config/env";

import { CRAWLER_TOKEN_HEADER, InternalServiceGuard } from "./internal.guard";

/** A guard built with this CRAWLER_INGEST_TOKEN value. */
function guardWith(token?: string) {
  return new InternalServiceGuard({ get: () => token } as unknown as ConfigService<Env, true>);
}

/** An execution context for a request with these headers. */
function contextWith(headers: Record<string, unknown>) {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext;
}

describe("InternalServiceGuard", () => {
  beforeEach(() => jest.spyOn(Logger.prototype, "warn").mockImplementation());
  afterEach(() => jest.restoreAllMocks());

  it("lets through a request with the configured token", () => {
    expect(guardWith("s3cret").canActivate(contextWith({ [CRAWLER_TOKEN_HEADER]: "s3cret" }))).toBe(
      true
    );
  });

  it.each([
    ["a wrong token of the same length", { [CRAWLER_TOKEN_HEADER]: "s3creX" }],
    ["a token of another length", { [CRAWLER_TOKEN_HEADER]: "s3cret-and-more" }],
    ["no token", {}],
    ["a repeated header", { [CRAWLER_TOKEN_HEADER]: ["s3cret", "s3cret"] }],
  ])("refuses a request with %s", (_, headers) => {
    expect(() => guardWith("s3cret").canActivate(contextWith(headers))).toThrow(ForbiddenException);
  });

  it("refuses every request when no token is configured, and warns once", () => {
    const guard = guardWith(undefined);
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1);
    expect(() => guard.canActivate(contextWith({ [CRAWLER_TOKEN_HEADER]: "" }))).toThrow(
      ForbiddenException
    );
    expect(() => guard.canActivate(contextWith({}))).toThrow(ForbiddenException);
  });
});
