import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";

import { AccountUpdateSchema } from "./user.controller";
import { UsernameAuthorizationGuard } from "./user.guard";

describe("UsernameAuthorizationGuard", () => {
  const guard = new UsernameAuthorizationGuard();
  const access = (username?: string, role?: Roles, type = Tokens.ACCESS) =>
    guard.canActivate({
      switchToHttp: () => ({
        getRequest: () => ({
          params: { username },
          session: role && { type, sub: { username: "someuser", role } },
        }),
      }),
    } as unknown as ExecutionContext);

  it("lets users access their own account, and admins any account", () => {
    expect(access("someuser", Roles.USER)).toBe(true);
    expect(access("another1", Roles.ADMIN)).toBe(true);
    expect(access(undefined)).toBe(true);
  });

  it("refuses the account of another user, and a request without an access token", () => {
    expect(() => access("another1", Roles.USER)).toThrow(ForbiddenException);
    expect(() => access("someuser")).toThrow(UnauthorizedException);
    expect(() => access("someuser", Roles.USER, Tokens.REFRESH)).toThrow(UnauthorizedException);
  });
});

describe("AccountUpdateSchema", () => {
  it.each([
    ["  Lan Anh ", "Lan Anh"],
    ["   ", null],
    [null, null],
  ])("saves the name %j as %j", (name, expected) => {
    expect(AccountUpdateSchema.parse({ name })).toEqual({ name: expected });
  });

  it("refuses a name which is too long", () => {
    expect(AccountUpdateSchema.safeParse({ name: "x".repeat(101) }).success).toBe(false);
  });

  it("does not let users choose their role", () => {
    expect(AccountUpdateSchema.parse({ name: "Name", role: Roles.ADMIN })).toEqual({
      name: "Name",
    });
  });
});
