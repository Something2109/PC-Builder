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
    // Not through the models, which have the columns of the later migrations
    const capacity = async () => {
      const [row] = await connection.query<{ capacity: number | null }>(
        "SELECT `capacity` FROM `hdd_spec` WHERE `id` = ?",
        { replacements: [id], type: QueryTypes.SELECT }
      );
      return row.capacity;
    };
    const applied = await deleteRules();

    await migrator.down({ to: "0010-part-cascade" });

    const { accessory_spec, ...others } = await deleteRules();
    expect(accessory_spec).toBe("CASCADE");
    expect(new Set(Object.values(others))).toEqual(new Set(["NO ACTION"]));
    expect(await capacity()).toBeNull();

    await migrator.up();
    expect(await deleteRules()).toEqual(applied);
  }, 60_000);

  it("keeps a code name unique within one brand only", async () => {
    const board = (brand: string, name: string) =>
      service.create({ part: Products.MAIN, name, code_name: "B760M", brand }, []);

    const first = await board("ASUS", "ASUS B760M");
    const second = await board("MSI", "MSI B760M");

    await expect(board("ASUS", "ASUS B760M again")).rejects.toThrow("code name");
    await service.delete(first.id);
    await service.delete(second.id);
  });

  it("refuses two parts with one slug, and two series with one name in a brand", async () => {
    const first = await create(Products.HDD, "Slug one", {});
    const second = await create(Products.HDD, "Slug two", {});
    await expect(
      connection.query(
        "UPDATE part_information a, part_information b SET a.slug = b.slug WHERE a.id = ? AND b.id = ?",
        { replacements: [first.id, second.id] }
      )
    ).rejects.toMatchObject({ name: "SequelizeUniqueConstraintError" });

    await connection.query("INSERT INTO brands (name) VALUES ('Series brand')");
    const series = () =>
      connection.query(
        "INSERT INTO series (name, brand_id) SELECT 'Line', id FROM brands WHERE name = 'Series brand'"
      );
    await series();
    await expect(series()).rejects.toMatchObject({ name: "SequelizeUniqueConstraintError" });

    await service.delete(first.id);
    await service.delete(second.id);
  });

  it("repairs the indexes which lost a column, and takes the change back", async () => {
    const migrator = createMigrator(connection);
    const columns = async (index: string) => {
      const rows = await connection.query<{ Column_name: string; Non_unique: number }>(
        "SHOW INDEX FROM part_information WHERE Key_name = ?",
        { replacements: [index], type: QueryTypes.SELECT }
      );
      return rows.map((row) => row.Column_name);
    };
    await migrator.down({ to: "0017-unique-keys" });
    await connection.query(
      "ALTER TABLE part_information DROP INDEX part_series_idx, ADD INDEX part_series_idx (part)"
    );

    await migrator.up();

    expect(await columns("part_series_idx")).toEqual(["part", "series_id"]);
    expect(await columns("part_idx")).toEqual([]);
    expect(await columns("part_brand_idx")).toEqual([]);
    expect(await columns("brand_code_name_idx")).toEqual(["brand_id", "code_name"]);

    await migrator.down({ to: "0017-unique-keys" });
    expect(await columns("part_brand_idx")).toEqual(["part", "brand_id"]);
    await migrator.up();
  }, 60_000);

  it("sets the article table of an older version aside", async () => {
    const migrator = createMigrator(connection);
    await migrator.down({ to: "0014-article" });
    await connection.query("CREATE TABLE article (topic VARCHAR(255) PRIMARY KEY)");
    await connection.query("INSERT INTO article VALUES ('old')");

    await migrator.up();

    const select = (sql: string) => connection.query(sql, { type: QueryTypes.SELECT });
    expect(await select("SELECT id, slug FROM article")).toEqual([]);
    expect(await select("SELECT topic FROM article_old")).toEqual([{ topic: "old" }]);
  }, 60_000);

  it("adds and backfills variant_group for RAM ending with its part number", async () => {
    const migrator = createMigrator(connection);
    await migrator.down({ to: "0016-part-variant-group" });

    const rows = [
      {
        id: "11111111-1111-4111-8111-111111111101",
        part: "ram",
        name: "G.Skill Trident Z5 32GB DDR5-6000 CL36 F5-6000J3636F16GX2-TZ5RK",
        code_name: "F5-6000J3636F16GX2-TZ5RK",
        slug: "gskill-tz5rk",
      },
      {
        id: "11111111-1111-4111-8111-111111111102",
        part: "ram",
        name: "Corsair Vengeance 32GB DDR5-6000 With Space",
        code_name: "With Space",
        slug: "corsair-with-space",
      },
      {
        id: "11111111-1111-4111-8111-111111111103",
        part: "cpu",
        name: "Intel Core i5-12400 i5-12400",
        code_name: "i5-12400",
        slug: "intel-i5-12400-mig",
      },
      {
        id: "11111111-1111-4111-8111-111111111104",
        part: "ram",
        name: "G.Skill Ripjaws F5X6000",
        code_name: "F5_6000",
        slug: "gskill-underscore",
      },
      {
        id: "11111111-1111-4111-8111-111111111105",
        part: "ram",
        name: "F5-ONLYCODE",
        code_name: "F5-ONLYCODE",
        slug: "gskill-onlycode",
      },
    ];
    try {
      for (const row of rows) {
        await connection.query(
          "INSERT INTO `part_information` (`id`, `part`, `name`, `code_name`, `slug`, " +
            "`created_at`, `updated_at`) VALUES (?, ?, ?, ?, ?, NOW(), NOW())",
          { replacements: [row.id, row.part, row.name, row.code_name, row.slug] }
        );
      }

      await migrator.up();

      const saved = await connection.query<{ id: string; variant_group: string | null }>(
        "SELECT `id`, `variant_group` FROM `part_information` WHERE `id` IN (?) ORDER BY `id`",
        { replacements: [rows.map((row) => row.id)], type: QueryTypes.SELECT }
      );
      expect(saved).toEqual([
        {
          id: rows[0].id,
          variant_group: "G.Skill Trident Z5 32GB DDR5-6000 CL36",
        },
        { id: rows[1].id, variant_group: null },
        { id: rows[2].id, variant_group: null },
        { id: rows[3].id, variant_group: null },
        { id: rows[4].id, variant_group: null },
      ]);

      const indexes = await connection.query<{ Key_name: string }>(
        "SHOW INDEX FROM `part_information` WHERE Key_name = 'part_variant_group_idx'",
        { type: QueryTypes.SELECT }
      );
      expect(indexes).toHaveLength(3);
    } finally {
      await migrator.up();
      await connection.query("DELETE FROM `part_information` WHERE `id` IN (?)", {
        replacements: [rows.map((row) => row.id)],
      });
    }
  }, 60_000);
});
