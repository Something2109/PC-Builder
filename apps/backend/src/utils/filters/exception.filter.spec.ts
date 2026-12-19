import { ArgumentsHost, HttpStatus, Logger, NotFoundException } from "@nestjs/common";
import { UniqueConstraintError, ValidationError, ValidationErrorItem } from "sequelize";
import { z } from "zod";

import { AppExceptionFilter } from "./exception.filter";

describe("AppExceptionFilter", () => {
  let filter: AppExceptionFilter;
  let reply: jest.Mock;
  const host = { getArgByIndex: jest.fn(), getArgs: jest.fn() } as unknown as ArgumentsHost;

  beforeEach(() => {
    reply = jest.fn();
    const httpAdapter = { reply, isHeadersSent: jest.fn().mockReturnValue(false), end: jest.fn() };
    filter = new AppExceptionFilter(httpAdapter as any);
    jest.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
    jest.spyOn(Logger, "error").mockImplementation(() => undefined);
  });

  const statusOf = () => reply.mock.calls[0][2];
  const bodyOf = () => reply.mock.calls[0][1];

  it("maps ZodError to 400 with field errors", () => {
    const result = z.object({ limit: z.number() }).safeParse({ limit: "x" });
    filter.catch(result.error, host);

    expect(statusOf()).toBe(HttpStatus.BAD_REQUEST);
    expect(bodyOf()).toHaveProperty("limit");
  });

  it("maps Sequelize UniqueConstraintError to 409", () => {
    filter.catch(new UniqueConstraintError({ fields: { slug: "abc" } } as any), host);

    expect(statusOf()).toBe(HttpStatus.CONFLICT);
  });

  it("maps Sequelize ValidationError to 400", () => {
    const item = Object.assign(Object.create(ValidationErrorItem.prototype), {
      message: "name cannot be null",
      path: "name",
    }) as ValidationErrorItem;
    const err = new ValidationError("invalid", [item]);
    filter.catch(err, host);

    expect(statusOf()).toBe(HttpStatus.BAD_REQUEST);
  });

  it("keeps HttpException status", () => {
    filter.catch(new NotFoundException("nope"), host);

    expect(statusOf()).toBe(HttpStatus.NOT_FOUND);
  });

  it("returns a generic 500 for unknown errors without leaking the message", () => {
    filter.catch(new Error("SELECT * FROM secret_table failed"), host);

    expect(statusOf()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(JSON.stringify(bodyOf())).not.toContain("secret_table");
  });
});
