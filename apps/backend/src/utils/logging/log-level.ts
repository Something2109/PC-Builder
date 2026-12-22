import { LogLevel } from "@nestjs/common";

/** Nest log levels from the most to the least severe. */
const LEVELS: LogLevel[] = ["fatal", "error", "warn", "log", "debug", "verbose"];

/**
 * The log levels to enable: the one named by LOG_LEVEL and every more severe one.
 * Defaults to "log" in production and "debug" elsewhere; SQL queries are logged at
 * "verbose", so only when LOG_LEVEL=verbose.
 */
export function getLogLevels(): LogLevel[] {
  const fallback: LogLevel = process.env.NODE_ENV === "production" ? "log" : "debug";
  const requested = process.env.LOG_LEVEL?.trim().toLowerCase() as LogLevel | undefined;
  const index = LEVELS.indexOf(requested && LEVELS.includes(requested) ? requested : fallback);
  return LEVELS.slice(0, index + 1);
}
