import { Infos, Products } from "@pc-builder/shared/part";
import { Sequelize } from "sequelize";

// The models need a connection configuration, but no database: every query is answered here.
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

const ID = "6f1c2c1e-6d0a-4c4b-9a7e-0d7b1c2f3a4b";

describe("fillPart", () => {
  const originalQuery = Sequelize.prototype.query;
  const writes: string[] = [];
  let PartInformation: any;
  let fillPart: typeof import("./fill").fillPart;
  let stored: Record<string, object[]>;

  beforeAll(() => {
    (Sequelize.prototype as any).query = async function (sql: any, options: any) {
      const text: string = typeof sql === "string" ? sql : sql.query;
      if (!/^SELECT/.test(text)) {
        writes.push(text);
        return [options?.instance, 1];
      }
      const existing = { isNewRecord: false, raw: true };
      if (options?.plain) {
        return PartInformation.build(
          { id: ID, part: Products.MAIN, name: "Board", slug: "board", url: "https://old.com/a" },
          existing
        );
      }
      const table = Object.keys(stored).find((name) => text.includes(`FROM \`${name}\``));
      if (!table) return [];
      const { target } = PartInformation.associations[table];
      return stored[table].map((row) => target.build({ id: ID, ...row }, existing));
    };
    require("@/models/Connection");
    PartInformation = require("@/models/parts").PartInformation;
    fillPart = require("./fill").fillPart;
  });

  afterAll(() => {
    Sequelize.prototype.query = originalQuery;
  });

  beforeEach(() => {
    writes.length = 0;
    stored = {};
  });

  const part = {
    part: Products.MAIN,
    name: "Board",
    code_name: "Board",
    url: "https://new.com/a",
    image_url: "https://new.com/a.png",
    [Infos.MAIN_SPEC]: { socket: "LGA1700", chipset: "B760" },
    [Infos.MAIN_POWER]: [{ type: "ATX 24 pin", count: 1 }],
  } as any;
  const infos = [Infos.MAIN_SPEC, Infos.MAIN_POWER];

  it("adds the empty information and keeps the stored values", async () => {
    stored = { [Infos.MAIN_SPEC]: [{ socket: "LGA1200", chipset: null }] };

    const { filled, kept } = await fillPart(ID, part, infos, false);
    expect(filled).toEqual(["image_url", "mainboard_spec.chipset", "mainboard_power"]);
    expect(kept).toEqual([
      { field: "url", stored: "https://old.com/a", given: "https://new.com/a" },
      { field: "mainboard_spec.socket", stored: "LGA1200", given: "LGA1700" },
    ]);
    expect(writes).toEqual([]);
  });

  it("replaces the values of the chosen column only", async () => {
    stored = { [Infos.MAIN_SPEC]: [{ socket: "LGA1200", chipset: "H610" }] };
    const fields = ["mainboard_spec.socket"];
    const result = await fillPart(ID, part, [Infos.MAIN_SPEC], true, undefined, fields);

    expect(result.replaced).toEqual([
      { field: "mainboard_spec.socket", stored: "LGA1200", given: "LGA1700" },
    ]);
    expect(result.kept.map(({ field }) => field)).toEqual(["url", "mainboard_spec.chipset"]);
    const update = writes.find((sql) => sql.startsWith("UPDATE `mainboard_spec`"));
    expect(update).toContain("`socket`");
    expect(update).not.toContain("`chipset`");
  });

  it("does not add rows to a table that has some", async () => {
    stored = { [Infos.MAIN_POWER]: [{ type: "ATX 12V 8 pin", count: 2 }] };
    expect((await fillPart(ID, part, [Infos.MAIN_POWER], false)).filled).toEqual(["image_url"]);
  });

  it("replaces all the rows of a chosen table", async () => {
    stored = { [Infos.MAIN_POWER]: [{ type: "ATX 12V 8 pin", count: 2 }] };
    const given = { ...part, [Infos.MAIN_POWER]: [{ type: "ATX Main 20 + 4 pin", count: 1 }] };
    const fields = [Infos.MAIN_POWER];
    const { replaced } = await fillPart(ID, given, fields, true, undefined, fields);

    expect(replaced.map(({ field }) => field)).toEqual([Infos.MAIN_POWER]);
    const rows = writes.filter((sql) => sql.includes("`mainboard_power`"));
    expect(rows.map((sql) => sql.split(" ")[0])).toEqual(["DELETE", "INSERT"]);
  });

  it("leaves the rows of a chosen table that are the given ones", async () => {
    stored = { [Infos.MAIN_POWER]: [{ type: "ATX 24 pin", count: 1 }] };
    const fields = [Infos.MAIN_POWER];
    const result = await fillPart(ID, part, [Infos.MAIN_POWER], true, undefined, fields);

    expect(result.replaced).toEqual([]);
    expect(writes.join()).not.toContain("`mainboard_power`");
  });

  it("only writes the columns it fills", async () => {
    stored = { [Infos.MAIN_SPEC]: [{ socket: "LGA1200", chipset: null }] };
    await fillPart(ID, part, [Infos.MAIN_SPEC], true);

    const update = writes.find((sql) => sql.startsWith("UPDATE `mainboard_spec`"));
    expect(update).toContain("`chipset`");
    expect(update).not.toContain("`socket`");
    expect(writes.join()).not.toContain("`slug`=");
  });
});
