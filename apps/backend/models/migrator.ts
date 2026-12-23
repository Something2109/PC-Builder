import { Sequelize } from "sequelize";
import { SequelizeStorage, Umzug } from "umzug";

import Migrations from "./migrations";

/**
 * Write an Umzug log record on one line, e.g. `event=migrated name=0001-baseline durationSeconds=1.015`.
 */
export function formatMigrationLog(message: Record<string, unknown>) {
  return Object.entries(message)
    .map(
      ([key, value]) =>
        `${key}=${typeof value === "object" ? JSON.stringify(value) : String(value)}`
    )
    .join(" ");
}

/**
 * Create the migrator of the database.
 * The applied migrations are recorded in the `SequelizeMeta` table.
 * @param sequelize - The connection to migrate.
 * @param logger - Where to log the progress, silent by default.
 */
export function createMigrator(
  sequelize: Sequelize,
  logger?: Pick<Console, "info" | "warn" | "error">
) {
  return new Umzug({
    migrations: Migrations,
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: logger
      ? {
          info: (message) => logger.info(formatMigrationLog(message)),
          warn: (message) => logger.warn(formatMigrationLog(message)),
          error: (message) => logger.error(formatMigrationLog(message)),
          debug: () => {},
        }
      : undefined,
  });
}

export type Migrator = ReturnType<typeof createMigrator>;
