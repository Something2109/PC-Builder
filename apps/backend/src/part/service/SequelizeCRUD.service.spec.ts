import { Infos, Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";
import { Sequelize } from "sequelize";

// The models need a connection configuration, but no database: every query is captured instead.
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

const PART_ID = "6f1c2c1e-6d0a-4c4b-9a7e-0d7b1c2f3a4b";
const queries: string[] = [];

describe("SequelizeCRUDService queries", () => {
  let service: any;
  let PartInformation: any;
  const originalQuery = Sequelize.prototype.query;

  beforeAll(() => {
    (Sequelize.prototype as any).query = async function (
      sql: string | { query: string },
      options?: { plain?: boolean }
    ) {
      const text = typeof sql === "string" ? sql : sql.query;
      queries.push(text);

      // The part itself exists, so the separate information queries run after it.
      if (options?.plain && text.includes("FROM `part_information`")) {
        return PartInformation.build(
          { id: PART_ID, part: Products.MAIN, name: "Board", slug: "board" },
          { isNewRecord: false }
        );
      }
      return [];
    };

    require("@/models/Connection");
    PartInformation = require("@/models/parts").PartInformation;
    const { SequelizeCRUDService } = require("./SequelizeCRUD.service");
    service = new SequelizeCRUDService(undefined, undefined);
  });

  afterAll(() => {
    Sequelize.prototype.query = originalQuery;
  });

  beforeEach(() => {
    queries.length = 0;
  });

  let oneToMany: Infos[];

  beforeAll(() => {
    oneToMany = Mapping.Info[Products.MAIN].filter(
      (info) => PartInformation.associations[info].isMultiAssociation
    );
  });

  it("does not join several one-to-many information in the detail query", async () => {
    expect(oneToMany.length).toBeGreaterThan(1);

    await service.get(PART_ID, Mapping.Info[Products.MAIN]);

    const [main] = queries;
    // The one-to-one information is still joined...
    expect(main).toContain("LEFT OUTER JOIN `mainboard_spec`");
    // ...but no one-to-many table, which would multiply the rows.
    for (const info of oneToMany) expect(main).not.toContain(`JOIN \`${info}\``);
  });

  it("fetches each one-to-many information in its own query", async () => {
    await service.get(PART_ID, Mapping.Info[Products.MAIN]);

    for (const info of oneToMany) {
      const query = queries.find((sql) => sql.includes(`FROM \`${info}\``));
      expect(query).toContain(`\`${info}\`.\`id\` IN ('${PART_ID}')`);
    }
    expect(queries).toHaveLength(1 + oneToMany.length);
  });

  it("finds a part by slug with the same includes", async () => {
    await service.get("board", [Infos.MAIN_SPEC, Infos.MAIN_PCIE]);

    expect(queries[0]).toContain("WHERE `part_information`.`slug` = 'board'");
    expect(queries[0]).not.toContain("JOIN `mainboard_pcie`");
    expect(queries.some((sql) => sql.includes("FROM `mainboard_pcie`"))).toBe(true);
  });

  describe("variants", () => {
    it("queries variants by code_name with cheapest live price and parses latency", async () => {
      const { Connection } = require("@/models/Connection");

      const { SequelizeCRUDService } = require("./SequelizeCRUD.service");
      const variantService = new SequelizeCRUDService(Connection, undefined);
      const spy = jest.spyOn(Connection, "query").mockImplementation(async (sql: any) => {
        queries.push(typeof sql === "string" ? sql : sql.query);
        return [
          {
            id: "v1",
            slug: "ram-v1",
            code_name: "F5-6000A",
            latency: "[36,36,36,96]",
            voltage: "1.35",
            price: "2500000",
          },
          {
            id: "v2",
            slug: "ram-v2",
            code_name: "F5-6000B",
            latency: null,
            voltage: null,
            price: null,
          },
        ] as any;
      });

      try {
        const result = await variantService.variants(5, "G.Skill Trident Z5 32GB");

        expect(result).toEqual([
          {
            id: "v1",
            slug: "ram-v1",
            code_name: "F5-6000A",
            latency: [36, 36, 36, 96],
            voltage: 1.35,
            price: 2500000,
          },
          {
            id: "v2",
            slug: "ram-v2",
            code_name: "F5-6000B",
            latency: null,
            voltage: null,
            price: null,
          },
        ]);
        expect(queries[0]).toContain("LEFT JOIN `ram_spec`");
        expect(queries[0]).toContain("`part_information`.`brand_id` = :brandId");
        expect(queries[0]).toContain("`part_information`.`variant_group` = :variantGroup");
        expect(queries[0]).toContain("SELECT MIN(`price`) FROM `retail_product`");
        expect(queries[0]).toContain("IN ('matched', 'approved')");
        expect(queries[0]).toContain(
          "ORDER BY `part_information`.`code_name` ASC, `part_information`.`id` ASC"
        );
        expect(spy).toHaveBeenCalledWith(expect.any(String), {
          type: "SELECT",
          replacements: {
            part: Products.RAM,
            brandId: 5,
            variantGroup: "G.Skill Trident Z5 32GB",
          },
        });
      } finally {
        spy.mockRestore();
      }
    });

    it("matches brand_id IS NULL when brandId is null", async () => {
      const { Connection } = require("@/models/Connection");

      const { SequelizeCRUDService } = require("./SequelizeCRUD.service");
      const variantService = new SequelizeCRUDService(Connection, undefined);
      const spy = jest.spyOn(Connection, "query").mockImplementation(async (sql: any) => {
        queries.push(typeof sql === "string" ? sql : sql.query);
        return [] as any;
      });

      try {
        await variantService.variants(null, "Group Name");

        expect(queries[0]).toContain("`part_information`.`brand_id` IS NULL");
        expect(spy).toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    });
  });
});
