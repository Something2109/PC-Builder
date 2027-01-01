import { QueryInterface, QueryTypes } from "sequelize";

type Context = { context: QueryInterface };

const PART = "part_information";

/**
 * Rebuild the indexes of the parts: some databases lost the second column of two of them. Also
 * make the slug unique, the code name unique within its brand, and a series unique in its brand.
 */
export async function up({ context: queryInterface }: Context) {
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${PART}\` ` +
      "DROP INDEX `part_idx`, DROP INDEX `part_brand_idx`, " +
      "DROP INDEX `part_series_idx`, ADD INDEX `part_series_idx` (`part`, `series_id`), " +
      "DROP INDEX `slug_idx`, ADD UNIQUE INDEX `slug_idx` (`slug`), " +
      "DROP INDEX `code_name`, ADD INDEX `code_name_idx` (`code_name`), " +
      "ADD UNIQUE INDEX `brand_code_name_idx` (`brand_id`, `code_name`)"
  );
  await queryInterface.sequelize.query(
    "ALTER TABLE `series` ADD UNIQUE INDEX `series_brand_name_idx` (`brand_id`, `name`)"
  );
}

export async function down({ context: queryInterface }: Context) {
  // MySQL drops the index it made for the foreign key once another one starts with its column
  const indexes = await queryInterface.sequelize.query<{ Key_name: string }>(
    "SHOW INDEX FROM `series` WHERE Column_name = 'brand_id' AND Seq_in_index = 1",
    { type: QueryTypes.SELECT }
  );
  const alone = indexes.every(({ Key_name }) => Key_name === "series_brand_name_idx");
  await queryInterface.sequelize.query(
    "ALTER TABLE `series` " +
      (alone ? "ADD INDEX `brand_id` (`brand_id`), " : "") +
      "DROP INDEX `series_brand_name_idx`"
  );
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${PART}\` ` +
      "DROP INDEX `brand_code_name_idx`, DROP INDEX `code_name_idx`, " +
      "ADD UNIQUE INDEX `code_name` (`code_name`), " +
      "DROP INDEX `slug_idx`, ADD INDEX `slug_idx` (`slug`), " +
      "DROP INDEX `part_series_idx`, ADD INDEX `part_series_idx` (`part`, `series_id`), " +
      "ADD INDEX `part_brand_idx` (`part`, `brand_id`), ADD INDEX `part_idx` (`part`)"
  );
}
