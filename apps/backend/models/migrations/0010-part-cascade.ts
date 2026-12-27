import { QueryInterface, QueryTypes } from "sequelize";

type ForeignKey = { table: string; name: string };

/** The newest information table was created with the rule the others get here. */
const ALREADY_CASCADE = "accessory_spec";

/**
 * The foreign keys from the id of an information to its part which have one of the rules.
 * Read from the database: the names MySQL gave them depend on how the tables were created.
 */
const foreignKeys = (queryInterface: QueryInterface, rules: string[]) =>
  queryInterface.sequelize.query<ForeignKey>(
    "SELECT k.TABLE_NAME AS `table`, k.CONSTRAINT_NAME AS `name` " +
      "FROM information_schema.KEY_COLUMN_USAGE k " +
      "JOIN information_schema.REFERENTIAL_CONSTRAINTS r " +
      "ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME " +
      "WHERE k.CONSTRAINT_SCHEMA = DATABASE() AND k.COLUMN_NAME = 'id' " +
      "AND k.REFERENCED_TABLE_NAME = 'part_information' AND r.DELETE_RULE IN (:rules) " +
      "ORDER BY k.TABLE_NAME",
    { type: QueryTypes.SELECT, replacements: { rules } }
  );

/**
 * In one statement, so the table is never without its foreign key. The new one gets its name from
 * MySQL, which refuses the name of a key dropped by the same statement.
 */
const setRule = (queryInterface: QueryInterface, { table, name }: ForeignKey, rule: string) =>
  queryInterface.sequelize.query(
    `ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${name}\`, ` +
      `ADD FOREIGN KEY (\`id\`) ` +
      `REFERENCES \`part_information\` (\`id\`) ON DELETE ${rule} ON UPDATE CASCADE`
  );

/** Delete the information of a part with it: MySQL refused to delete a part which had any. */
export async function up({ context: queryInterface }: { context: QueryInterface }) {
  for (const key of await foreignKeys(queryInterface, ["NO ACTION", "RESTRICT"])) {
    await setRule(queryInterface, key, "CASCADE");
  }
}

export async function down({ context: queryInterface }: { context: QueryInterface }) {
  for (const key of await foreignKeys(queryInterface, ["CASCADE"])) {
    if (key.table !== ALREADY_CASCADE) await setRule(queryInterface, key, "NO ACTION");
  }
}
