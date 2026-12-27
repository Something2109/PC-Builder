import { Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";
import { QueryTypes, Sequelize } from "sequelize";

import { createMigrator } from "@/models/migrator";
import { describeOnMySQL, openTestDatabase } from "@/models/testing";

/**
 * The migrations on a real MySQL server, which the other tests replace: only it enforces the
 * foreign keys and the ranges of the columns.
 */
describeOnMySQL("Migrations on MySQL", () => {
  let close: () => Promise<void>;
  let connection: Sequelize;
  let service: any;

  /** The rule of every foreign key from the id of an information to its part. */
  const deleteRules = async () => {
    const rows = await connection.query<{ name: string; rule: string }>(
      "SELECT k.TABLE_NAME AS name, r.DELETE_RULE AS rule " +
        "FROM information_schema.KEY_COLUMN_USAGE k " +
        "JOIN information_schema.REFERENTIAL_CONSTRAINTS r " +
        "ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME " +
        "WHERE k.CONSTRAINT_SCHEMA = DATABASE() AND k.COLUMN_NAME = 'id' " +
        "AND k.REFERENCED_TABLE_NAME = 'part_information'",
      { type: QueryTypes.SELECT }
    );
    return Object.fromEntries(rows.map(({ name, rule }) => [name, rule]));
  };

  const create = (product: Products, name: string, info: object) =>
    service.create({ part: product, name, code_name: name, ...info }, Mapping.Info[product]);

  beforeAll(async () => {
    ({ connection, close } = await openTestDatabase());
    const { SequelizeCRUDService } = require("src/part/service/SequelizeCRUD.service");
    service = new SequelizeCRUDService(connection, undefined);
  }, 60_000);

  afterAll(() => close?.());

  it("deletes a part with all its information", async () => {
    const { id } = await create(Products.MAIN, "Board", {
      mainboard_spec: { socket: "AM5" },
      mainboard_power: [{ type: "ATX Main 20 + 4 pin", count: 1 }],
    });

    await service.delete(id);

    expect(await service.get(id)).toBeNull();
    for (const table of ["mainboard_spec", "mainboard_power"]) {
      expect(
        await connection.query(`SELECT id FROM ${table}`, { type: QueryTypes.SELECT })
      ).toEqual([]);
    }
  });

  it("deletes only the information which is given as null, or as an empty list", async () => {
    const infos = Mapping.Info[Products.MAIN];
    const { id } = await create(Products.MAIN, "Board without", {
      mainboard_spec: { socket: "AM5", chipset: null },
      mainboard_power: [{ type: "ATX Main 20 + 4 pin", count: 1 }],
    });

    const withoutPower = await service.set(id, { mainboard_power: [] }, infos);
    expect(withoutPower.mainboard_power).toEqual([]);
    expect(withoutPower.mainboard_spec).toMatchObject({ socket: "AM5", chipset: null });

    const withoutSpec = await service.set(id, { mainboard_spec: null }, infos);
    expect(withoutSpec).toMatchObject({ name: "Board without", mainboard_spec: null });

    // The other tests look for what is left in the tables
    await service.delete(id);
  });

  it("keeps the capacity of a hard drive of several terabytes", async () => {
    const { id } = await create(Products.HDD, "Drive", { hdd_spec: { capacity: 24576 } });

    const { hdd_spec } = await service.get(id, Mapping.Info[Products.HDD]);
    expect(hdd_spec.capacity).toBe(24576);
  });

  it("deletes the rows of every information table with the part", async () => {
    const tables = [...new Set(Object.values(Mapping.Info).flat())] as string[];

    expect(await deleteRules()).toEqual(
      Object.fromEntries(tables.map((table) => [table, "CASCADE"]))
    );
  });

  it("takes the foreign keys and the capacity back, and applies them again", async () => {
    const migrator = createMigrator(connection);
    const { id } = await create(Products.HDD, "Large", { hdd_spec: { capacity: 2048 } });
    const capacity = async () =>
      (await service.get(id, Mapping.Info[Products.HDD])).hdd_spec.capacity;
    const applied = await deleteRules();

    await migrator.down({ to: "0010-part-cascade" });

    const { accessory_spec, ...others } = await deleteRules();
    expect(accessory_spec).toBe("CASCADE");
    expect(new Set(Object.values(others))).toEqual(new Set(["NO ACTION"]));
    expect(await capacity()).toBeNull();

    await migrator.up();
    expect(await deleteRules()).toEqual(applied);
  });

  it("sets the article table of an older version aside", async () => {
    const migrator = createMigrator(connection);
    await migrator.down({ to: "0014-article" });
    await connection.query("CREATE TABLE article (topic VARCHAR(255) PRIMARY KEY)");
    await connection.query("INSERT INTO article VALUES ('old')");

    await migrator.up();

    const select = (sql: string) => connection.query(sql, { type: QueryTypes.SELECT });
    expect(await select("SELECT id, slug FROM article")).toEqual([]);
    expect(await select("SELECT topic FROM article_old")).toEqual([{ topic: "old" }]);
  });
});
