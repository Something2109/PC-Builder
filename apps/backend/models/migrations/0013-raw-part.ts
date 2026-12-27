import { QueryInterface } from "sequelize";

const TABLE = "raw_part";

/**
 * Create the table of the crawled parts, which were in MongoDB.
 * The command `move-raw-parts` moves the old ones.
 */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` BIGINT NOT NULL AUTO_INCREMENT, " +
      "`scraper` VARCHAR(64) NOT NULL, " +
      "`product` VARCHAR(32) NOT NULL, " +
      // Binary: two pages can differ only by the case of a letter.
      "`url` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin, " +
      "`hash` CHAR(64) NOT NULL, " +
      "`record` LONGTEXT NOT NULL, " +
      "`session_id` VARCHAR(255) NOT NULL, " +
      "`created_at` DATETIME NOT NULL, " +
      "`updated_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      `UNIQUE INDEX \`${TABLE}_hash\` (\`hash\`), ` +
      `INDEX \`${TABLE}_scraper_product_url\` (\`scraper\`, \`product\`, \`url\`(191))` +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
