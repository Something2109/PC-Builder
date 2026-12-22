import { Sequelize } from "sequelize";
import { SequelizeStorage, Umzug } from "umzug";

import Migrations from "./migrations";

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
          info: (message) => logger.info(message),
          warn: (message) => logger.warn(message),
          error: (message) => logger.error(message),
          debug: () => {},
        }
      : undefined,
  });
}

export type Migrator = ReturnType<typeof createMigrator>;
