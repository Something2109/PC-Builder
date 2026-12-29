import { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { join } from "path";

import { largeBodies } from "./utils/body-limits";
import { requestLogger } from "./utils/logging/request-logger";

/** What the application does with every request, before the modules. */
export function setupApp(app: NestExpressApplication, { frontendUrl }: { frontendUrl: string }) {
  app.useStaticAssets(join(process.cwd(), "cdn"), { prefix: "/cdn/" });
  app.setGlobalPrefix("api");
  app.enableCors({ origin: frontendUrl, credentials: true });

  // First, to log the refused requests too
  app.use(requestLogger);
  // The browsers say which site a request comes from. The crawler and the MCP server say nothing.
  app.enableCsrfProtection({ trustedOrigins: [frontendUrl] });

  // Nest only reads the cookies for the handlers: the session is read before them
  app.use(cookieParser());
  for (const [path, parse] of largeBodies()) app.use(path, parse);
}
