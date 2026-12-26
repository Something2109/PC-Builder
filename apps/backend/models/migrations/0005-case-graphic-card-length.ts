import { QueryInterface } from "sequelize";

const TABLE = "case_spec";

/** Keep the longest graphic card a case has room for. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` ADD COLUMN \`max_graphic_card_length\` FLOAT`
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` DROP COLUMN \`max_graphic_card_length\``
  );
}
