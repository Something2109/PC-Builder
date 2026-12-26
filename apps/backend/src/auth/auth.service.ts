import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Tokens } from "@pc-builder/shared/API";
import { ChangePasswordOptions, JwtPayload } from "@pc-builder/shared/user";
import { randomUUID } from "node:crypto";
import { Sequelize } from "sequelize-typescript";
import { UserService } from "src/user/user.service";

import { Rotation, SessionService } from "./session.service";

export const REFRESH_TOKEN_DAYS = 30;

/** The tokens to give to the client. Without a refresh token, it keeps the one it has. */
export type SessionTokens = { access_token: string; refresh_token?: string };

type RefreshPayload = { type: Tokens; sub: JwtPayload; sid?: string };

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private sessionService: SessionService,
    private sequelize: Sequelize
  ) {}

  async signUp(username: string, password: string) {
    const user = await this.userService.create({ username, password });

    if (!user) throw new ConflictException(`Username ${username} has been used`);

    return await this.logIn(username, password);
  }

  async logIn(username: string, password: string) {
    const user = await this.userService.verify({ username, password });
    const sessionId = randomUUID();
    const tokens = await this.signTokens(user, sessionId);

    await this.sessionService.open(
      sessionId,
      user.id,
      tokens.refresh_token,
      this.refreshTokenExpiry()
    );

    return { user, tokens };
  }

  async refresh(refresh_token: string): Promise<{ user: JwtPayload; tokens: SessionTokens }> {
    const token = this.toToken(refresh_token);
    const payload = await this.verifyRefreshToken(token);

    // The role may have changed, or the user may be gone, since the token was signed.
    const user = await this.userService.getIdentity(payload.sub.id);
    if (!user) throw new UnauthorizedException("Invalid Refresh Token");

    const tokens = await this.signTokens(user, payload.sid);
    const rotation = await this.sessionService.rotate(
      payload.sid,
      token,
      tokens.refresh_token,
      this.refreshTokenExpiry()
    );

    if (rotation === Rotation.REFUSED) throw new UnauthorizedException("Invalid Refresh Token");
    // The concurrent request which replaced the token gives the new one to the client.
    if (rotation === Rotation.CONCURRENT) {
      return { user, tokens: { access_token: tokens.access_token } };
    }

    return { user, tokens };
  }

  /** Close the session of the refresh token. The other devices of the user stay signed in. */
  async logOut(refresh_token: string) {
    try {
      const { sid } = await this.verifyRefreshToken(this.toToken(refresh_token));
      await this.sessionService.close(sid);
    } catch (err) {
      // An invalid token has no session to close.
      if (!(err instanceof UnauthorizedException)) throw err;
    }
  }

  /**
   * Change the password of the signed in user, and close their sessions on the other devices.
   * The refresh token tells which session to keep. It must still be open: a device whose
   * session was closed can use its access token for some minutes more, but not for this.
   */
  async changePassword(userId: string, refresh_token: string, options: ChangePasswordOptions) {
    const { sid, sub } = await this.verifyRefreshToken(this.toToken(refresh_token));
    if (sub.id !== userId || !(await this.sessionService.isOpen(sid, userId)))
      throw new UnauthorizedException("Invalid Refresh Token");

    // Together: a new password must not leave the other sessions open.
    await this.sequelize.transaction(async (transaction) => {
      await this.userService.changePassword(userId, options, transaction);
      await this.sessionService.closeOthers(sid, userId, transaction);
    });
  }

  private toToken(bearer: string) {
    return bearer.split(" ")[1] ?? "";
  }

  private refreshTokenExpiry() {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + REFRESH_TOKEN_DAYS);
    return expiry;
  }

  private async verifyRefreshToken(token: string): Promise<RefreshPayload & { sid: string }> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshPayload>(token);
    } catch (err) {
      throw new UnauthorizedException(
        (err as Error).name === "TokenExpiredError"
          ? "Refresh Token Expired"
          : "Invalid Refresh Token"
      );
    }

    const { type, sid } = payload;
    if (type !== Tokens.REFRESH || !sid) throw new UnauthorizedException("Invalid Refresh Token");

    return { ...payload, sid };
  }

  private async signTokens(user: JwtPayload, sessionId: string) {
    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync({ sub: user, type: Tokens.ACCESS }),
      this.jwtService.signAsync(
        { sub: user, type: Tokens.REFRESH, sid: sessionId },
        // The id makes two tokens signed in the same second differ.
        { expiresIn: `${REFRESH_TOKEN_DAYS} days`, jwtid: randomUUID() }
      ),
    ]);

    return { access_token, refresh_token };
  }
}
