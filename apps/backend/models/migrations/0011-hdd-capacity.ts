import { QueryInterface } from "sequelize";

const TABLE = "hdd_spec";

/** The capacity is in GB: a drive of 1 TB did not fit. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` MODIFY COLUMN \`capacity\` INTEGER`
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  // MySQL refuses to shrink the column while a value does not fit
  await queryInterface.sequelize.query(
    `UPDATE \`${TABLE}\` SET \`capacity\` = NULL WHERE \`capacity\` > 127`
  );
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` MODIFY COLUMN \`capacity\` TINYINT`
  );
}
