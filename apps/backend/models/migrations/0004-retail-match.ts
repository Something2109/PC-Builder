import { QueryInterface } from "sequelize";

const TABLE = "retail_product";

/** Link the products of the shops to the parts of the catalog. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` ` +
      "ADD COLUMN `product` VARCHAR(255), " +
      "ADD COLUMN `status` VARCHAR(16) NOT NULL DEFAULT 'unmatched', " +
      "ADD COLUMN `part_id` CHAR(36) BINARY, " +
      `ADD INDEX \`${TABLE}_status\` (\`status\`, \`product\`), ` +
      `ADD CONSTRAINT \`${TABLE}_part\` FOREIGN KEY (\`part_id\`) ` +
      "REFERENCES `part_information` (`id`) ON DELETE SET NULL ON UPDATE CASCADE"
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` DROP FOREIGN KEY \`${TABLE}_part\`, ` +
      `DROP INDEX \`${TABLE}_status\`, ` +
      "DROP COLUMN `part_id`, DROP COLUMN `status`, DROP COLUMN `product`"
  );
}
