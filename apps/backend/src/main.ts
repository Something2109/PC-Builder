import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "./app.module";
import { setupApp } from "./app.setup";
import { Env } from "./config/env";
import { getLogLevels } from "./utils/logging/log-level";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(),
    // Express would only ever call the first of two handlers of the same route
    routeConflictPolicy: { duplicate: "error" },
  });
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  setupApp(app, { frontendUrl: config.get("FRONTEND_URL", { infer: true }) });
  // On a deploy, answer the requests already received before stopping
  app.enableShutdownHooks();

  await app.listen(config.get("PORT", { infer: true }));
}
bootstrap();
