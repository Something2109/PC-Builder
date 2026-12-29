import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Sequelize } from "sequelize-typescript";

import { createMigrator } from "@/models/migrator";

import { Env } from "../config/env";

/**
 * Apply the pending database migrations when the application starts,
 * before it accepts requests. Set `DB_MIGRATE=false` to skip it
 * (e.g. when the migrations are run separately with `npm run migrate`).
 */
@Injectable()
export class MigrationService implements OnModuleInit {
  private readonly logger = new Logger("Migration");

  constructor(
    private readonly sequelize: Sequelize,
    private readonly config: ConfigService<Env, true>
  ) {}

  async onModuleInit() {
    if (!this.config.get("DB_MIGRATE", { infer: true })) {
      this.logger.log("Skipping the database migrations (DB_MIGRATE=false).");
      return;
    }

    const migrations = await createMigrator(this.sequelize, {
      info: (message) => this.logger.log(message),
      warn: (message) => this.logger.warn(message),
      error: (message) => this.logger.error(message),
    }).up();

    this.logger.log(
      migrations.length > 0
        ? `Applied ${migrations.length} migration(s): ${migrations.map((m) => m.name).join(", ")}`
        : "The database is up to date."
    );
  }
}
