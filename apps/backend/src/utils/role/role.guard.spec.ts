import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Session, Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";

import { AuthGuard } from "./role.guard";

function context(path: string, session?: Session) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ path, session }) }),
  } as unknown as ExecutionContext;
}

const session = (role: Roles, type = Tokens.ACCESS) =>
  ({ type, sub: { username: "user", role } }) as unknown as Session;

describe("AuthGuard", () => {
  const reflector = new Reflector();
  const guard = new AuthGuard(reflector);
  const requireRoles = (roles?: Roles[]) =>
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(roles);

  afterEach(() => jest.restoreAllMocks());

  it("lets anyone through a route without roles", async () => {
    requireRoles(undefined);

    await expect(guard.canActivate(context("/part"))).resolves.toBe(true);
  });

  it("rejects an anonymous user on a protected route", async () => {
    requireRoles([Roles.ADMIN]);

    await expect(guard.canActivate(context("/part"))).rejects.toThrow(UnauthorizedException);
  });

  it("rejects a refresh token outside the auth routes", async () => {
    requireRoles([Roles.ADMIN]);

    await expect(
      guard.canActivate(context("/part", session(Roles.ADMIN, Tokens.REFRESH)))
    ).rejects.toThrow(UnauthorizedException);
  });

  it("accepts a refresh token on the auth routes", async () => {
    requireRoles([Roles.ADMIN]);

    await expect(
      guard.canActivate(context("/auth/refresh", session(Roles.ADMIN, Tokens.REFRESH)))
    ).resolves.toBe(true);
  });

  it("rejects a user without the required role", async () => {
    requireRoles([Roles.ADMIN]);

    await expect(guard.canActivate(context("/part", session(Roles.USER)))).rejects.toThrow(
      ForbiddenException
    );
  });

  it("accepts a user with one of the required roles", async () => {
    requireRoles([Roles.ADMIN, Roles.GUEST]);

    await expect(guard.canActivate(context("/part", session(Roles.GUEST)))).resolves.toBe(true);
  });
});
