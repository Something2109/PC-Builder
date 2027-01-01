import { QueryInterface } from "sequelize";

import Migrations from ".";
import { up } from "./0001-baseline";
import BaselineSchema from "./0001-baseline.sql";

process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

describe("Migrations", () => {
  it("are named in order with unique names", () => {
    const names = Migrations.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual(names);
    names.forEach((name) => expect(name).toMatch(/^\d{4}-[a-z0-9-]+$/));
  });

  it("create the table of every model", async () => {
    const { Connection } = require("@/models/Connection");
    const tables = Object.values(Connection.models).map((model: any) => model.getTableName());
    // An empty database, which has no foreign key to change either
    const query = jest.fn(async (_sql: string) => []);
    const context = {
      tableExists: jest.fn(async () => false),
      sequelize: { query },
    } as unknown as QueryInterface;

    for (const { name, up } of Migrations) await up({ name, context });

    const created = query.mock.calls.flatMap(
      ([sql]) => /^CREATE TABLE IF NOT EXISTS `([^`]+)`/.exec(sql)?.[1] ?? []
    );
    expect(created.sort()).toEqual([...tables].sort());
  });

  it("0005 adds the longest graphic card of a case, and takes it away", async () => {
    const { name, up, down } = Migrations.find(({ name }) => name.startsWith("0005-"))!;
    const query = jest.fn();
    const context = { sequelize: { query } } as unknown as QueryInterface;

    await up({ name, context });
    await down!({ name, context });

    expect(query.mock.calls).toEqual([
      ["ALTER TABLE `case_spec` ADD COLUMN `max_graphic_card_length` FLOAT"],
      ["ALTER TABLE `case_spec` DROP COLUMN `max_graphic_card_length`"],
    ]);
  });

  it("0009 makes room for the cores of the server processors, and takes it away", async () => {
    const { name, up, down } = Migrations.find(({ name }) => name.startsWith("0009-"))!;
    const query = jest.fn();
    const context = { sequelize: { query } } as unknown as QueryInterface;

    await up({ name, context });
    await down!({ name, context });

    expect(query.mock.calls).toEqual([
      ["ALTER TABLE `cpu_core_config` MODIFY COLUMN `count` SMALLINT"],
      // MySQL refuses to shrink the column while a value does not fit
      ["UPDATE `cpu_core_config` SET `count` = NULL WHERE `count` > 127"],
      ["ALTER TABLE `cpu_core_config` MODIFY COLUMN `count` TINYINT"],
    ]);
  });

  it("0015 adds the tags of an article with an empty list for existing rows, and takes it away", async () => {
    const { name, up, down } = Migrations.find(({ name }) => name.startsWith("0015-"))!;
    const query = jest.fn();
    const context = { sequelize: { query } } as unknown as QueryInterface;

    await up({ name, context });
    await down!({ name, context });

    expect(query.mock.calls).toEqual([
      ["ALTER TABLE `article` ADD COLUMN `tag` JSON"],
      ["UPDATE `article` SET `tag` = JSON_ARRAY() WHERE `tag` IS NULL"],
      ["ALTER TABLE `article` MODIFY COLUMN `tag` JSON NOT NULL"],
      ["ALTER TABLE `article` DROP COLUMN `tag`"],
    ]);
  });

  it("0016 adds variant_group, backfills RAM rows, indexes it, and takes it away", async () => {
    const { name, up, down } = Migrations.find(({ name }) => name.startsWith("0016-"))!;
    const query = jest.fn();
    const context = { sequelize: { query } } as unknown as QueryInterface;

    await up({ name, context });
    await down!({ name, context });

    expect(query.mock.calls).toEqual([
      ["ALTER TABLE `part_information` ADD COLUMN `variant_group` VARCHAR(255)"],
      [expect.stringContaining("UPDATE `part_information` SET `variant_group` = NULLIF(")],
      [
        "ALTER TABLE `part_information` ADD INDEX `part_variant_group_idx` " +
          "(`part`, `brand_id`, `variant_group`)",
      ],
      ["ALTER TABLE `part_information` DROP INDEX `part_variant_group_idx`"],
      ["ALTER TABLE `part_information` DROP COLUMN `variant_group`"],
    ]);
    const updateSql = query.mock.calls[1][0] as string;
    expect(updateSql).toContain("`part` = 'ram'");
    expect(updateSql).toContain("`code_name` NOT LIKE '% %'");
    expect(updateSql).toContain(
      "RIGHT(`name`, CHAR_LENGTH(`code_name`) + 1) = CONCAT(' ', `code_name`)"
    );
  });

  describe("0001-baseline", () => {
    it("only creates the missing tables, with their indexes", async () => {
      const existing = new Set(BaselineSchema.map(({ table }) => table));
      existing.delete("part_information");
      const query = jest.fn();
      const queryInterface = {
        tableExists: jest.fn(async (table: string) => existing.has(table)),
        sequelize: { query },
      } as unknown as QueryInterface;

      await up({ context: queryInterface });

      const statements = query.mock.calls.map(([sql]) => sql as string);
      expect(statements[0]).toMatch(/^CREATE TABLE IF NOT EXISTS `part_information`/);
      expect(
        statements.slice(1).every((sql) => sql.startsWith("ALTER TABLE `part_information`"))
      ).toBe(true);
      expect(statements).toHaveLength(
        BaselineSchema.find(({ table }) => table === "part_information")!.statements.length
      );
    });

    it("leaves an existing database untouched", async () => {
      const query = jest.fn();
      const queryInterface = {
        tableExists: jest.fn(async () => true),
        sequelize: { query },
      } as unknown as QueryInterface;

      await up({ context: queryInterface });

      expect(query).not.toHaveBeenCalled();
    });

    it("creates the referenced tables first", () => {
      const order = BaselineSchema.map(({ table }) => table);

      for (const { table, statements } of BaselineSchema) {
        for (const [, referenced] of statements[0].matchAll(/REFERENCES `([^`]+)`/g)) {
          if (referenced === table) continue;
          expect(order.indexOf(referenced)).toBeLessThan(order.indexOf(table));
        }
      }
    });
  });
});
