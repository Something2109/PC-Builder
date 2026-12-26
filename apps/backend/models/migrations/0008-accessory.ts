import { QueryInterface } from "sequelize";

const TABLE = "accessory_spec";

/** The cards, modules and holders sold around the main parts. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` CHAR(36) BINARY NOT NULL, " +
      "`type` VARCHAR(255), " +
      "`interface` VARCHAR(255), " +
      "`controller` VARCHAR(255), " +
      "`created_at` DATETIME NOT NULL, " +
      "`updated_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      "INDEX `accessory_spec_type_idx` (`type`), " +
      "FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) " +
      "ON DELETE CASCADE ON UPDATE CASCADE" +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
