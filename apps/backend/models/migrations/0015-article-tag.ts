import { QueryInterface } from "sequelize";

/** Add the free tags of an article, with an empty list for the rows saved before. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query("ALTER TABLE `article` ADD COLUMN `tag` JSON");
  await queryInterface.sequelize.query(
    "UPDATE `article` SET `tag` = JSON_ARRAY() WHERE `tag` IS NULL"
  );
  await queryInterface.sequelize.query("ALTER TABLE `article` MODIFY COLUMN `tag` JSON NOT NULL");
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  await queryInterface.sequelize.query("ALTER TABLE `article` DROP COLUMN `tag`");
}
