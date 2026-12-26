import { QueryInterface } from "sequelize";

const TABLE = "saved_build";

/** Create the table of the builds kept in the accounts. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` CHAR(36) BINARY, " +
      "`user_id` CHAR(36) BINARY NOT NULL, " +
      "`name` VARCHAR(100) NOT NULL, " +
      "`parts` JSON NOT NULL, " +
      // Binary: two links can differ only by the case of a letter.
      "`share_id` CHAR(22) BINARY, " +
      "`created_at` DATETIME NOT NULL, " +
      "`updated_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      `INDEX \`${TABLE}_user_id\` (\`user_id\`), ` +
      `UNIQUE INDEX \`${TABLE}_share_id\` (\`share_id\`), ` +
      "FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE" +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
