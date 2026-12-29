import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { timingSafeEqual } from "node:crypto";
import { Env } from "src/config/env";

/** The header the crawler service sends its shared token in. */
export const CRAWLER_TOKEN_HEADER = "x-crawler-token";

/**
 * Allow a request only when it carries the token shared with the crawler service
 * (the CRAWLER_INGEST_TOKEN variable). Without a configured token every request is refused.
 * Used on the endpoints for the other services, which have no session.
 */
@Injectable()
export class InternalServiceGuard implements CanActivate {
  private readonly logger = new Logger(InternalServiceGuard.name);
  private readonly token?: Buffer;

  constructor(config: ConfigService<Env, true>) {
    const token = config.get("CRAWLER_INGEST_TOKEN", { infer: true });
    if (token) {
      this.token = Buffer.from(token);
    } else {
      this.logger.warn(
        "CRAWLER_INGEST_TOKEN is not set: internal crawler endpoints refuse every request."
      );
    }
  }

  canActivate(context: ExecutionContext): boolean {
    const header = context.switchToHttp().getRequest().headers[CRAWLER_TOKEN_HEADER];
    const received = Buffer.from(typeof header === "string" ? header : "");

    if (
      !this.token ||
      received.length !== this.token.length ||
      !timingSafeEqual(received, this.token)
    ) {
      throw new ForbiddenException("Invalid internal service token.");
    }
    return true;
  }
}
