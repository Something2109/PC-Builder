import { QueryInterface } from "sequelize";

const TABLE = "saved_build";

/** Let some saved builds be shown to everybody as samples. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` ADD COLUMN \`sample\` VARCHAR(16)`
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(`ALTER TABLE \`${TABLE}\` DROP COLUMN \`sample\``);
}
