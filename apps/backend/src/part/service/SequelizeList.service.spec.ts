import { Infos, Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";
import { Sequelize } from "sequelize";

// The models need a connection configuration, but no database: every query is captured instead.
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

const queries: string[] = [];

describe("SequelizeListService queries", () => {
  let service: any;
  const originalQuery = Sequelize.prototype.query;

  beforeAll(() => {
    (Sequelize.prototype as any).query = async function (sql: string | { query: string }) {
      queries.push(typeof sql === "string" ? sql : sql.query);
      return [];
    };

    require("@/models/Connection");
    const { SequelizeListService } = require("./SequelizeList.service");
    service = new SequelizeListService();
  });

  afterAll(() => {
    Sequelize.prototype.query = originalQuery;
  });

  beforeEach(() => {
    queries.length = 0;
  });

  const list = (product: Products, options: Record<string, unknown> = {}) =>
    service.list(
      { page: 1, limit: 50, part: { part: [product] }, ...options },
      Mapping.SummaryAttributeMapping[product]
    );

  /** The main SELECT of the part list (not the count nor the separate information queries). */
  const mainSelect = () =>
    queries.find(
      (sql) =>
        sql.startsWith("SELECT") &&
        sql.includes("FROM `part_information`") &&
        !sql.includes("count(")
    )!;

  it("finds the processors with several sockets by each of them", async () => {
    await list(Products.CPU, { [Infos.CPU_SPEC]: { socket: ["LGA775"], family: ["Core 2"] } });

    const sql = queries.join("\n");
    expect(sql).toContain("IN ('LGA775')");
    for (const pattern of ["LGA775, %", "%, LGA775", "%, LGA775, %"]) {
      expect(sql).toContain(`LIKE '${pattern}'`);
    }
    expect(sql).toContain("IN ('Core 2')");
  });

  it("keeps the part query flat when the summary has one-to-many information", async () => {
    await list(Products.CASE, { q: "nzxt", sort_key: "brand", sort_order: "desc" });

    const sql = mainSelect();
    // No subquery wrapping the parts: the search and sort can use the brand join.
    expect(sql).not.toMatch(/FROM \(SELECT/);
    expect(sql).not.toContain("case_mainboard_support");
    expect(sql).toContain("ORDER BY `brandRelation`.`name` DESC");
    expect(sql).toContain("LIMIT 0, 50");
  });

  it("keeps the parts without a launch date last in both directions", async () => {
    for (const sort_order of ["asc", "desc"]) {
      queries.length = 0;
      await list(Products.CPU, { sort_key: "launch_date", sort_order });

      expect(mainSelect()).toMatch(
        new RegExp(
          "ORDER BY `part_information`.`launch_date` IS NULL ASC, " +
            `\`part_information\`.\`launch_date\` ${sort_order.toUpperCase()}`
        )
      );
    }
  });

  it("sorts by the cheapest price in stock, the parts without one last", async () => {
    for (const sort_order of ["asc", "desc"]) {
      queries.length = 0;
      await list(Products.CPU, { sort_key: "price", sort_order });

      const [, order] = mainSelect().split(" ORDER BY ");
      expect(order).toMatch(
        new RegExp(
          "^\\(SELECT MIN\\(`price`\\) FROM `retail_product` WHERE [^)]*`availability` = 1.*" +
            `IS NULL ASC, \\(SELECT MIN.* ${sort_order.toUpperCase()}, \`part_information\`.\`name\` ASC`
        )
      );
      // Not the doubtful matches.
      expect(order).toContain("IN ('matched', 'approved')");
    }
  });

  it("limits the price in the list and in its count", async () => {
    await list(Products.CPU, { price_min: 1000000, price_max: 2500000 });

    const selects = queries.filter((sql) => sql.includes("FROM `part_information`"));
    expect(selects).toHaveLength(2);
    for (const sql of selects) {
      expect(sql).toMatch(/SELECT MIN\(`price`\).*>= 1000000/);
      expect(sql).toMatch(/SELECT MIN\(`price`\).*<= 2500000/);
    }
  });

  it("does not read the prices when nobody asks", async () => {
    await list(Products.CPU);
    expect(queries.join()).not.toContain("retail_product");
  });

  it("sorts by name when no valid sort is given", async () => {
    for (const options of [{}, { sort_key: "password" }]) {
      queries.length = 0;
      await list(Products.CPU, options);

      expect(mainSelect()).toContain(
        "ORDER BY `part_information`.`name` ASC, `part_information`.`id` ASC"
      );
    }
  });

  it("fetches one-to-many information in separate queries", async () => {
    await list(Products.CASE);

    expect(queries.some((sql) => sql.includes("FROM `case_mainboard_support`"))).toBe(false);
    // The separate queries only run once the parts are known; with no part there is none.
    expect(mainSelect()).not.toContain("`case_psu_support`");
  });

  it("searches the brand and series with subqueries", async () => {
    await list(Products.COOLER, { q: "noctua" });

    const sql = mainSelect();
    expect(sql).toContain(
      "`part_information`.`brand_id` IN (SELECT `id` FROM `brands` AS `brand` WHERE `brand`.`name` LIKE '%noctua%')"
    );
    expect(sql).toMatch(/`series_id` IN \(SELECT `id` FROM `series`/);
    expect(sql).not.toMatch(/FROM \(SELECT/);
  });

  it("escapes the LIKE wildcards of the search", async () => {
    await list(Products.CPU, { q: "100%_" });

    expect(mainSelect()).toContain("LIKE '%100\\\\%\\\\_%'");
  });

  it("filters by information that is not in the summary", async () => {
    // The mainboard summary has no PCIe information.
    expect(Mapping.SummaryAttributeMapping[Products.MAIN][Infos.MAIN_PCIE]).toBeUndefined();

    await list(Products.MAIN, { [Infos.MAIN_PCIE]: { width: ["x16"] } });

    for (const sql of queries) {
      expect(sql).toContain(
        "`part_information`.`id` IN (SELECT `id` FROM `mainboard_pcie` AS `mainboard_pcie` WHERE `mainboard_pcie`.`width` IN ('x16'))"
      );
    }
  });

  it("filters one-to-many information without restricting the displayed rows", async () => {
    await list(Products.CASE, { [Infos.CASE_MAIN]: { form_factor: ["ATX"] } });

    const sql = mainSelect();
    expect(sql).toMatch(/`part_information`\.`id` IN \(SELECT `id` FROM `case_mainboard_support`/);
    expect(sql).not.toContain("INNER JOIN");
  });

  it("filters numeric ranges of an information", async () => {
    await list(Products.MAIN, { [Infos.MAIN_SPEC]: { ram_slot: [4, 8] } });

    expect(mainSelect()).toContain("`mainboard_spec`.`ram_slot` BETWEEN 4 AND 8");
  });

  it("counts the parts with the same conditions", async () => {
    await list(Products.MAIN, { q: "asus", [Infos.MAIN_PCIE]: { width: ["x16"] } });

    const count = queries.find((sql) => sql.includes("count("))!;
    expect(count).toContain("count(DISTINCT(`part_information`.`id`))");
    expect(count).toContain("`mainboard_pcie`");
    expect(count).toContain("LIKE '%asus%'");
  });

  it("searches the brand with a subquery in the filter values queries", async () => {
    await service.filter(
      { page: 1, limit: 20, q: "intel", part: { part: [Products.CPU] } },
      { part: ["brand"], [Infos.CPU_SPEC]: ["socket"] }
    );

    const socket = queries.find((sql) => sql.startsWith("SELECT `cpu_spec`.`socket`"))!;
    expect(socket).toMatch(/`part`\.`brand_id` IN \(SELECT `id` FROM `brands`/);

    const brand = queries.find((sql) => sql.includes("GROUP BY `brandRelation`.`id`"))!;
    expect(brand).toMatch(/`part_information`\.`brand_id` IN \(SELECT `id` FROM `brands`/);
  });
});
