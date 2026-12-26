import { QueryInterface } from "sequelize";

const TABLE = "retail_price";

/** Keep the former prices of the shops, starting with the ones known now. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `CREATE TABLE IF NOT EXISTS \`${TABLE}\` (` +
      "`link` VARCHAR(255) NOT NULL, " +
      "`recorded_at` DATETIME NOT NULL, " +
      "`price` INTEGER NOT NULL, " +
      "`availability` TINYINT(1) NOT NULL, " +
      "PRIMARY KEY (`link`, `recorded_at`), " +
      "FOREIGN KEY (`link`) REFERENCES `retail_product` (`link`) " +
      "ON DELETE CASCADE ON UPDATE CASCADE" +
      ") ENGINE=InnoDB"
  );
  await queryInterface.sequelize.query(
    `INSERT IGNORE INTO \`${TABLE}\` (\`link\`, \`recorded_at\`, \`price\`, \`availability\`) ` +
      "SELECT `link`, `updated_at`, COALESCE(`price`, 0), COALESCE(`availability`, 0) " +
      "FROM `retail_product`"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.dropTable(TABLE);
}
