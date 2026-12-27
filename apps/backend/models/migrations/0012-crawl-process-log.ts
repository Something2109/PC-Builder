import { QueryInterface } from "sequelize";

const TABLE = "crawl_process_log";

/** Create the table of the logs of the crawls, which were in MongoDB. The old ones are not moved. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`id` BIGINT NOT NULL AUTO_INCREMENT, " +
      "`session_id` VARCHAR(255) NOT NULL, " +
      "`scraper_name` VARCHAR(255) NOT NULL, " +
      "`product` VARCHAR(32) NOT NULL, " +
      "`url` TEXT NOT NULL, " +
      "`status` VARCHAR(16) NOT NULL, " +
      "`fetch_stage` JSON NOT NULL, " +
      "`extract_stage` JSON NOT NULL, " +
      "`parse_stage` JSON NOT NULL, " +
      "`error_details` JSON, " +
      "`created_at` DATETIME NOT NULL, " +
      "PRIMARY KEY (`id`), " +
      // The rows are read in the order of an index: they are too large to be sorted in memory
      `INDEX \`${TABLE}_session_id_created_at\` (\`session_id\`, \`created_at\`), ` +
      `INDEX \`${TABLE}_scraper_name_created_at\` (\`scraper_name\`, \`created_at\`), ` +
      `INDEX \`${TABLE}_created_at\` (\`created_at\`)` +
      ") ENGINE=InnoDB"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
