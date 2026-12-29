import {
  Body,
  Controller,
  Cookies,
  Post,
  UseGuards,
  Res,
  HttpCode,
  UnauthorizedException,
  Get,
} from "@nestjs/common";
import { Session, Tokens } from "@pc-builder/shared/API";
import { LogInOptions, SignUpOptions } from "@pc-builder/shared/user";
import { CookieOptions, Response } from "express";
import { AuthSession } from "src/utils/role/role.decorator";

import { LoginAuthorizationGuard } from "./auth.guard";
import { AuthService, REFRESH_TOKEN_DAYS, SessionTokens } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(new LoginAuthorizationGuard())
  @Post("signup")
  async signUp(
    @Res({ passthrough: true }) res: Response,
    @Body({ schema: SignUpOptions }) payload: SignUpOptions
  ) {
    const { user, tokens } = await this.authService.signUp(payload.username, payload.password);

    this.setTokens(res, tokens);

    return user;
  }

  @UseGuards(new LoginAuthorizationGuard())
  @HttpCode(200)
  @Post("login")
  async logIn(
    @Res({ passthrough: true }) res: Response,
    @Body({ schema: LogInOptions }) payload: LogInOptions
  ) {
    const { user, tokens } = await this.authService.logIn(payload.username, payload.password);

    this.setTokens(res, tokens);

    return user;
  }

  @Get("me")
  async getMe(@Cookies(Tokens.ACCESS) accessToken?: string, @AuthSession() session?: Session) {
    if (!accessToken) {
      return { user: null };
    }

    if (!session) {
      throw new UnauthorizedException("Invalid or expired session");
    }

    return { user: session.sub };
  }

  @HttpCode(200)
  @Post("refresh")
  async refreshToken(
    @Res({ passthrough: true }) res: Response,
    @Cookies(Tokens.REFRESH) refresh_token?: string
  ) {
    if (!refresh_token) {
      throw new UnauthorizedException("No Refresh Token provided");
    }

    const { user, tokens } = await this.authService.refresh(refresh_token);

    this.setTokens(res, tokens);

    return user;
  }

  @HttpCode(200)
  @Post("logout")
  async logOut(
    @Res({ passthrough: true }) res: Response,
    @Cookies(Tokens.REFRESH) refresh_token?: string
  ) {
    if (refresh_token) await this.authService.logOut(refresh_token);

    this.setTokens(res);

    return {};
  }

  /** Set the cookies of the tokens, or clear them without tokens. */
  private setTokens(res: Response, tokens?: SessionTokens) {
    const { access_token, refresh_token } = tokens ?? {};

    const access_token_expires = new Date();
    access_token_expires.setMinutes(access_token_expires.getMinutes() + 30);
    this.setTokenCookie(res, Tokens.ACCESS, access_token, {
      expires: access_token_expires,
    });

    // Tokens without a refresh token: the client keeps the one it has.
    if (!tokens || refresh_token) {
      const refresh_token_expires = new Date();
      refresh_token_expires.setDate(refresh_token_expires.getDate() + REFRESH_TOKEN_DAYS);
      this.setTokenCookie(res, Tokens.REFRESH, refresh_token, {
        expires: refresh_token_expires,
      });
    }
  }

  private setTokenCookie(res: Response, name: string, token?: string, options?: CookieOptions) {
    const cookieOptions = {
      sameSite: "lax",
      secure: true,
      httpOnly: true,
      path: "/",
      ...options,
    } as const;

    if (!token) {
      res.clearCookie(name, {
        sameSite: cookieOptions.sameSite,
        secure: cookieOptions.secure,
        httpOnly: cookieOptions.httpOnly,
        path: cookieOptions.path,
      });
    } else {
      res.cookie(name, `Bearer ${token}`, cookieOptions);
    }
  }
}
