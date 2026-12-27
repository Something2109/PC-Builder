import { QueryInterface } from "sequelize";

const TABLE = "article";

/**
 * Create the table of the articles, which were in MongoDB.
 * The command `move-articles` moves the old ones.
 *
 * A database from before MongoDB can still have an `article` table with other columns. It is
 * renamed, as its rows cannot be read anymore but are not ours to delete.
 */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  if (await queryInterface.tableExists(TABLE)) {
    await queryInterface.renameTable(TABLE, `${TABLE}_old`);
  }

  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` CHAR(24) NOT NULL, " +
      "`slug` VARCHAR(512) BINARY, " +
      "`topic` JSON NOT NULL, " +
      "`part` JSON NOT NULL, " +
      "`title` TEXT NOT NULL, " +
      "`author` VARCHAR(255) NOT NULL DEFAULT 'admin', " +
      "`standfirst` MEDIUMTEXT NOT NULL, " +
      "`cover` MEDIUMTEXT, " +
      "`icon` MEDIUMTEXT, " +
      "`content` JSON NOT NULL, " +
      "`status` VARCHAR(16) NOT NULL DEFAULT 'draft', " +
      "`views` INTEGER NOT NULL DEFAULT 0, " +
      "`published_at` DATETIME, " +
      "`created_at` DATETIME NOT NULL, " +
      "`updated_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      `UNIQUE INDEX \`${TABLE}_slug\` (\`slug\`), ` +
      `INDEX \`${TABLE}_status\` (\`status\`)` +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
