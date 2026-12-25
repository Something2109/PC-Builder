import { QueryInterface } from "sequelize";

const TABLE = "user_session";

/**
 * Create the table of the signed in devices, which replaces `user.refresh_token_hash`.
 * The old column is kept, unused, so the previous version of the backend still runs.
 */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` CHAR(36) BINARY, " +
      "`user_id` CHAR(36) BINARY NOT NULL, " +
      "`token_hash` CHAR(64) NOT NULL, " +
      "`previous_token_hash` CHAR(64), " +
      "`rotated_at` DATETIME, " +
      "`expires_at` DATETIME NOT NULL, " +
      "`created_at` DATETIME NOT NULL, " +
      "`updated_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      `INDEX \`${TABLE}_user_id\` (\`user_id\`), ` +
      "FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE" +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
