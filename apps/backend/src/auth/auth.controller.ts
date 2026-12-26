import {
  Body,
  Controller,
  Post,
  UseGuards,
  Res,
  HttpCode,
  UnauthorizedException,
  Req,
  Get,
  Header,
  UsePipes,
} from "@nestjs/common";
import { Session, Tokens } from "@pc-builder/shared/API";
import { LogInOptions, SignUpOptions } from "@pc-builder/shared/user";
import { CookieOptions, Request, Response } from "express";
import { getAccessToken, getRefreshToken } from "src/utils/auth/tokens";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { LoginAuthorizationGuard } from "./auth.guard";
import { AuthService, REFRESH_TOKEN_DAYS, SessionTokens } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(new LoginAuthorizationGuard())
  @Post("signup")
  @UsePipes(new ZodValidationPipe(SignUpOptions))
  async signUp(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() payload: SignUpOptions
  ) {
    const { user, tokens } = await this.authService.signUp(payload.username, payload.password);

    this.setTokens(req, res, tokens);

    res.json(user);
  }

  @UseGuards(new LoginAuthorizationGuard())
  @HttpCode(200)
  @Post("login")
  @UsePipes(new ZodValidationPipe(LogInOptions))
  async logIn(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() payload: LogInOptions
  ) {
    const { user, tokens } = await this.authService.logIn(payload.username, payload.password);

    this.setTokens(req, res, tokens);

    res.json(user);
  }

  /**
   * Issue the CSRF cookie of the current session, signed in or not.
   * Clients must call it before their first protected request.
   */
  @Get("csrf")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  issueCsrfToken(@Req() req: Request) {
    req.csrfToken?.();
  }

  @Get("me")
  async getMe(@Req() req: Request & { session?: Session }) {
    const accessToken = getAccessToken(req);

    if (!accessToken) {
      return { user: null };
    }

    const session = req.session;
    if (!session) {
      throw new UnauthorizedException("Invalid or expired session");
    }

    return { user: session.sub };
  }

  @HttpCode(200)
  @Post("refresh")
  async refreshToken(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refresh_token = getRefreshToken(req);

    if (!refresh_token) {
      throw new UnauthorizedException("No Refresh Token provided");
    }

    const { user, tokens } = await this.authService.refresh(refresh_token);

    this.setTokens(req, res, tokens);

    res.json(user);
  }

  @HttpCode(200)
  @Post("logout")
  async logOut(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refresh_token = getRefreshToken(req);
    if (refresh_token) await this.authService.logOut(refresh_token);

    this.setTokens(req, res);

    res.json({});
  }

  /** Set the cookies of the tokens, or clear them without tokens. */
  private setTokens(req: Request, res: Response, tokens?: SessionTokens) {
    const { access_token, refresh_token } = tokens ?? {};

    const access_token_expires = new Date();
    access_token_expires.setMinutes(access_token_expires.getMinutes() + 30);
    this.setTokenCookie(req, res, Tokens.ACCESS, access_token, {
      expires: access_token_expires,
    });

    // Tokens without a refresh token: the client keeps the one it has.
    if (!tokens || refresh_token) {
      const refresh_token_expires = new Date();
      refresh_token_expires.setDate(refresh_token_expires.getDate() + REFRESH_TOKEN_DAYS);
      this.setTokenCookie(req, res, Tokens.REFRESH, refresh_token, {
        expires: refresh_token_expires,
      });
    }

    req.csrfToken && req.csrfToken();
  }

  private setTokenCookie(
    req: Request,
    res: Response,
    name: string,
    token?: string,
    options?: CookieOptions
  ) {
    const cookieOptions = {
      sameSite: "lax",
      secure: true,
      httpOnly: true,
      path: "/",
      ...options,
    } as const;

    if (!token) {
      delete req.cookies[name];
      res.clearCookie(name, {
        sameSite: cookieOptions.sameSite,
        secure: cookieOptions.secure,
        httpOnly: cookieOptions.httpOnly,
        path: cookieOptions.path,
      });
    } else {
      const formattedToken = `Bearer ${token}`;
      req.cookies[name] = formattedToken;
      res.cookie(name, formattedToken, cookieOptions);
    }
  }
}
