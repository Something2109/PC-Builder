import { QueryInterface } from "sequelize";

const TABLE = "part_information";
const INDEX = "part_variant_group_idx";

/** Add the variant group of a part, backfilling RAM names that end with their part number. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` ADD COLUMN \`variant_group\` VARCHAR(255)`
  );
  await queryInterface.sequelize.query(
    `UPDATE \`${TABLE}\` ` +
      "SET `variant_group` = NULLIF(" +
      "TRIM(LEFT(`name`, CHAR_LENGTH(`name`) - CHAR_LENGTH(`code_name`) - 1)), ''" +
      ") " +
      "WHERE `part` = 'ram' " +
      "AND `code_name` IS NOT NULL " +
      "AND `code_name` <> '' " +
      "AND `code_name` NOT LIKE '% %' " +
      "AND CHAR_LENGTH(`name`) > CHAR_LENGTH(`code_name`) + 1 " +
      "AND RIGHT(`name`, CHAR_LENGTH(`code_name`) + 1) = CONCAT(' ', `code_name`)"
  );
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${TABLE}\` ADD INDEX \`${INDEX}\` (\`part\`, \`brand_id\`, \`variant_group\`)`
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query(`ALTER TABLE \`${TABLE}\` DROP INDEX \`${INDEX}\``);
  await queryInterface.sequelize.query(`ALTER TABLE \`${TABLE}\` DROP COLUMN \`variant_group\``);
}
