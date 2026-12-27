import { Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";
import { QueryTypes, Sequelize } from "sequelize";

import { createMigrator } from "@/models/migrator";

/**
 * The migrations on a real MySQL server, which the other tests replace: only it enforces the
 * foreign keys and the ranges of the columns. Skipped without `TEST_MYSQL_URL`, such as
 * `mysql://root:password@127.0.0.1:3306`. The tests work in a database of their own.
 */
const url = process.env.TEST_MYSQL_URL;
const DATABASE = `migration_test_${process.pid}`;

(url ? describe : describe.skip)("Migrations on MySQL", () => {
  let server: Sequelize;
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
    const { hostname, port, username, password } = new URL(url!);
    // A server just started wants its key used once without TLS. It then remembers the password,
    // so the connection of the models, which must not accept a key this way, is let in.
    const dialectOptions = { allowPublicKeyRetrieval: true };
    server = new Sequelize(url!, { logging: false, dialectOptions });
    await server.query(`CREATE DATABASE \`${DATABASE}\``);

    // The models read them as soon as they are imported
    Object.assign(process.env, {
      ...{ DATABASE_HOST: hostname, DATABASE_PORT: port || "3306", DATABASE_NAME: DATABASE },
      ...{ DATABASE_USERNAME: username, DATABASE_PASSWORD: decodeURIComponent(password) },
    });
    delete process.env.MYSQL_HOST;
    delete process.env.MYSQL_PORT;
    delete process.env.MYSQL_SSL_CA;

    connection = require("@/models/Connection").Connection;
    (connection as any).options.logging = false;
    const { SequelizeCRUDService } = require("src/part/service/SequelizeCRUD.service");
    service = new SequelizeCRUDService(connection, undefined);

    await createMigrator(connection).up();
  }, 60_000);

  afterAll(async () => {
    await connection?.close();
    await server?.query(`DROP DATABASE IF EXISTS \`${DATABASE}\``);
    await server?.close();
  });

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
});
