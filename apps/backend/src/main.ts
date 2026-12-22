import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { doubleCsrf } from "csrf-csrf";
import { Request } from "express";
import { join } from "path";

import { AppModule } from "./app.module";
import { getAccessToken } from "./utils/auth/tokens";
import { getLogLevels } from "./utils/logging/log-level";
import { requestLogger } from "./utils/logging/request-logger";

/** Endpoints the crawler service posts to, which carry the shared crawler token, not a CSRF token. */
const CRAWLER_INTERNAL_PATHS = new Set(["/api/crawler/ingest", "/api/crawler/trace"]);

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(),
  });
  app.useStaticAssets(join(process.cwd(), "cdn"), {
    prefix: "/cdn/",
  });
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
  });

  const { doubleCsrfProtection } = doubleCsrf({
    getSecret: () => process.env.CSRF_SECRET!,
    getSessionIdentifier: getAccessToken,
    skipCsrfProtection: (request: Request) =>
      request.originalUrl.startsWith("/api/auth") ||
      request.originalUrl.includes("/mapper/") ||
      request.originalUrl.includes("/bulk") ||
      // Service-to-service calls from the crawler, guarded by InternalServiceGuard instead
      CRAWLER_INTERNAL_PATHS.has(request.originalUrl.split("?")[0]),
    cookieName: "CSRF_Token",
    cookieOptions: {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      secure: true,
    },
    errorConfig: { message: "Invalid CSRF token." },
  });

  app.use(requestLogger, cookieParser(), doubleCsrfProtection);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
