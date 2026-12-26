import { BadRequestException, ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Session, Tokens } from "@pc-builder/shared/API";
import { ChangePasswordOptions, Roles } from "@pc-builder/shared/user";
import { AuthGuard } from "src/utils/role/role.guard";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { AccountController } from "./account.controller";

describe("AccountController", () => {
  const access = (session?: Session) =>
    new AuthGuard(new Reflector()).canActivate({
      getHandler: () => AccountController.prototype.changePassword,
      getClass: () => AccountController,
      switchToHttp: () => ({ getRequest: () => ({ path: "/api/account/password", session }) }),
    } as unknown as ExecutionContext);

  it("needs a signed in user, of any role", async () => {
    await expect(access()).rejects.toThrow(UnauthorizedException);

    for (const role of Object.values(Roles)) {
      const sub = { id: "u1", username: "someuser", role };
      await expect(access({ type: Tokens.ACCESS, sub })).resolves.toBe(true);
      await expect(access({ type: Tokens.REFRESH, sub })).rejects.toThrow(UnauthorizedException);
    }
  });
});

describe("the body to change a password", () => {
  const pipe = new ZodValidationPipe(ChangePasswordOptions);
  const errorOf = (body: object) => {
    try {
      pipe.transform(body);
    } catch (err) {
      return (err as BadRequestException).getResponse();
    }
  };

  it("has the rules of a new account for the new password only", () => {
    expect(errorOf({ currentPassword: "old", newPassword: "é".repeat(36) })).toBeUndefined();
    expect(errorOf({ currentPassword: "old", newPassword: "short" })).toEqual({
      newPassword: "Password must be at least 8 characters long.",
    });
    expect(errorOf({ currentPassword: "old", newPassword: "é".repeat(37) })).toEqual({
      newPassword: "Password is too long.",
    });
  });

  it("needs both passwords", () => {
    expect(errorOf({ currentPassword: "", newPassword: "long enough" })).toEqual({
      currentPassword: "Enter your current password.",
    });
    expect(errorOf({})).toEqual({
      currentPassword: expect.any(String),
      newPassword: expect.any(String),
    });
  });
});
