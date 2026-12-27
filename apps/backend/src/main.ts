import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { doubleCsrf } from "csrf-csrf";
import { join } from "path";

import { AppModule } from "./app.module";
import { skipCsrfProtection } from "./utils/auth/csrf";
import { getAccessToken } from "./utils/auth/tokens";
import { largeBodies } from "./utils/body-limits";
import { getLogLevels } from "./utils/logging/log-level";
import { requestLogger } from "./utils/logging/request-logger";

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
  for (const [path, parse] of largeBodies()) app.use(path, parse);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
