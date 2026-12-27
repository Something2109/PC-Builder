import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { doubleCsrf } from "csrf-csrf";
import { json, NextFunction, Request, Response } from "express";
import { join } from "path";

import { AppModule } from "./app.module";
import { skipCsrfProtection } from "./utils/auth/csrf";
import { getAccessToken } from "./utils/auth/tokens";
import { getLogLevels } from "./utils/logging/log-level";
import { requestLogger } from "./utils/logging/request-logger";

/** The routes which take batches of records. */
const LARGE_BODY_PATHS = [
  "/api/crawler/ingest",
  "/api/crawler/parts",
  "/api/crawler/trace",
  "/api/mapper",
  "/api/retail/import",
  /^\/api\/part\/[^/]+\/bulk\/?$/,
];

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
    skipCsrfProtection,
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
  // Batches of crawled data and imported parts are larger than the default 100 KB
  // (wrapped: Nest leaves out its own parser when it finds one named "jsonParser")
  const parseLargeJson = json({ limit: "10mb" });
  app.use(LARGE_BODY_PATHS, (req: Request, res: Response, next: NextFunction) =>
    parseLargeJson(req, res, next)
  );

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
