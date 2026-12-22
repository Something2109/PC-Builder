import { QueryInterface } from "sequelize";

import BaselineSchema from "./0001-baseline.sql";

/**
 * Create the tables of the schema at the time the migrations were introduced.
 * A database created before the migrations (with `sync`) already has them:
 * the existing tables are left untouched, only the missing ones are created.
 */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  for (const { table, statements } of BaselineSchema) {
    if (await queryInterface.tableExists(table)) continue;

    for (const statement of statements) {
      await queryInterface.sequelize.query(statement);
    }
  }
}

export async function down() {
  throw new Error("The baseline migration cannot be reverted: drop the database instead.");
}
