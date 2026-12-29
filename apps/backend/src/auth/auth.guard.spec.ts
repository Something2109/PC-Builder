import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";

import { LoginAuthorizationGuard } from "./auth.guard";

const session = {
  type: Tokens.ACCESS,
  sub: { id: "user-1", username: "testuser1", role: Roles.USER },
};

function makeContext(reqSession?: typeof session): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ session: reqSession }),
    }),
  } as ExecutionContext;
}

describe("LoginAuthorizationGuard", () => {
  describe("when a session is not required (default)", () => {
    const guard = new LoginAuthorizationGuard();

    it("allows requests without a session", async () => {
      await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    });

    it("rejects requests with an active session", async () => {
      await expect(guard.canActivate(makeContext(session))).rejects.toThrow(
        new ForbiddenException("You have logged in as testuser1")
      );
    });
  });

  describe("when a session is required", () => {
    const guard = new LoginAuthorizationGuard(true);

    it("allows requests with a session", async () => {
      await expect(guard.canActivate(makeContext(session))).resolves.toBe(true);
    });

    it("rejects requests without a session", async () => {
      await expect(guard.canActivate(makeContext())).rejects.toThrow(
        new UnauthorizedException("You must log in to do this action!")
      );
    });
  });
});
