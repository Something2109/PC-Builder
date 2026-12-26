import { Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import { ChangePasswordOptions, Roles } from "@pc-builder/shared/user";
import { Request } from "express";
import { getRefreshToken } from "src/utils/auth/tokens";
import { AuthUser, Role } from "src/utils/role/role.decorator";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { AuthService } from "./auth.service";

/** The account of the signed in user. Not under /auth, which has no CSRF protection. */
@Role(...Object.values(Roles))
@Controller("account")
export class AccountController {
  constructor(private authService: AuthService) {}

  @HttpCode(204)
  @Post("password")
  async changePassword(
    @Req() req: Request,
    @AuthUser("id") userId: string,
    @Body(new ZodValidationPipe(ChangePasswordOptions)) body: ChangePasswordOptions
  ) {
    await this.authService.changePassword(userId, getRefreshToken(req), body);
  }
}
