import { QueryInterface } from "sequelize";

const TABLE = "cpu_core_config";

/** The newest server processors have more than 127 cores of one kind. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(`ALTER TABLE \`${TABLE}\` MODIFY COLUMN \`count\` SMALLINT`);
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  // MySQL refuses to shrink the column while a value does not fit
  await queryInterface.sequelize.query(
    `UPDATE \`${TABLE}\` SET \`count\` = NULL WHERE \`count\` > 127`
  );
  await queryInterface.sequelize.query(`ALTER TABLE \`${TABLE}\` MODIFY COLUMN \`count\` TINYINT`);
}
