import { Body, Controller, Cookies, HttpCode, Post } from "@nestjs/common";
import { Tokens } from "@pc-builder/shared/API";
import { ChangePasswordOptions, Roles } from "@pc-builder/shared/user";
import { AuthUser, Role } from "src/utils/role/role.decorator";

import { AuthService } from "./auth.service";

/** The account of the signed in user. */
@Role(...Object.values(Roles))
@Controller("account")
export class AccountController {
  constructor(private authService: AuthService) {}

  @HttpCode(204)
  @Post("password")
  async changePassword(
    @AuthUser("id") userId: string,
    @Body({ schema: ChangePasswordOptions }) body: ChangePasswordOptions,
    @Cookies(Tokens.REFRESH) refreshToken = ""
  ) {
    await this.authService.changePassword(userId, refreshToken, body);
  }
}
