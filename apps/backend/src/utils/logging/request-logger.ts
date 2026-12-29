import { Logger } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";

/** Paths hit by health checks, left out of the request log. */
const IGNORED_PATHS = new Set(["/api/health"]);

const logger = new Logger("HTTP");

/**
 * Log every HTTP request once it has been answered: method, path, status and duration.
 * The query string is left out, as it may carry identifiers or tokens.
 * Server errors are logged as errors, client errors as warnings.
 * Registered before the protection against forged requests, so the refused ones are logged too.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const path = req.originalUrl.split("?")[0];
  if (IGNORED_PATHS.has(path)) return next();

  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `${req.method} ${path} ${res.statusCode} ${ms.toFixed(1)}ms`;

    if (res.statusCode >= 500) logger.error(line);
    else if (res.statusCode >= 400) logger.warn(line);
    else logger.log(line);
  });

  next();
}
