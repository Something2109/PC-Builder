import { Infos, Products } from "@pc-builder/shared/part";
import * as Mapping from "@pc-builder/shared/part/mapping";
import { MatchStatus } from "@pc-builder/shared/retailer/Product";
import { Sequelize } from "sequelize";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

describeOnMySQL("RAM variants on MySQL", () => {
  let close: () => Promise<void>;
  let connection: Sequelize;
  let crudService: any;
  let listService: any;
  let partService: any;
  let PartInformation: any;
  let RetailProduct: any;

  beforeAll(async () => {
    ({ connection, close } = await openTestDatabase());
    PartInformation = require("@/models/parts").PartInformation;
    RetailProduct = require("@/models/sellers/SellerProduct.entity").default;
    const { BrandService } = require("src/brand/brand.service");
    const BrandModel = require("@/models/parts/Brand.entity").default;
    const SeriesModel = require("@/models/parts/Series.entity").default;
    const { PartService } = require("../part.service");
    const { ParseService } = require("./Parser.service");
    const { SequelizeCRUDService } = require("./SequelizeCRUD.service");
    const { SequelizeListService } = require("./SequelizeList.service");

    crudService = new SequelizeCRUDService(connection, undefined);
    listService = new SequelizeListService();
    partService = new PartService(
      new ParseService(),
      listService,
      crudService,
      new BrandService(BrandModel, SeriesModel)
    );
  }, 60_000);

  afterAll(() => close?.());

  const createRam = (
    name: string,
    code_name: string,
    brand: string,
    ram_spec: Record<string, unknown> = {}
  ) =>
    crudService.create(
      { part: Products.RAM, name, code_name, brand, [Infos.RAM_SPEC]: ram_spec },
      Mapping.Info[Products.RAM]
    );

  const addOffer = (link: string, partId: string, price: number, overrides: object = {}) =>
    RetailProduct.create({
      link,
      retailer: "shop",
      name: link,
      price,
      availability: true,
      product: Products.RAM,
      status: MatchStatus.MATCHED,
      partId,
      ...overrides,
    });

  it("groups RAM on list, filters before grouping, and adds variants on detail", async () => {
    const groupA = "G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000 CL36";
    const groupB = "G.Skill Ripjaws S5 32GB (2x16GB) DDR5-5600 CL28";
    const created: any[] = [];

    try {
      const v1 = await createRam(
        `${groupA} F5-6000J3636F16GX2-TZ5RA`,
        "F5-6000J3636F16GX2-TZ5RA",
        "G.Skill",
        { speed: 6000, capacity: 32, voltage: 1.35, latency: [36, 36, 36, 96] }
      );
      created.push(v1);
      const v2 = await createRam(
        `${groupA} F5-6000J3636F16GX2-TZ5RB`,
        "F5-6000J3636F16GX2-TZ5RB",
        "G.Skill",
        { speed: 6000, capacity: 32, voltage: 1.4, latency: [36, 38, 38, 96] }
      );
      created.push(v2);
      const vOtherBrand = await createRam(
        `${groupA} F5-6000J3636F16GX2-OTHER`,
        "F5-6000J3636F16GX2-OTHER",
        "Corsair",
        { speed: 6000, capacity: 32 }
      );
      created.push(vOtherBrand);
      const solo = await createRam(
        `${groupB} F5-5600J2834F16GX2-RS5K`,
        "F5-5600J2834F16GX2-RS5K",
        "G.Skill",
        { speed: 5600, capacity: 32 }
      );
      created.push(solo);

      // v2 is cheaper than v1; vOtherBrand has a review-only price that must be ignored.
      await addOffer("https://shop.example/v1", v1.id, 3_500_000);
      await addOffer("https://shop.example/v2", v2.id, 2_900_000);
      await addOffer("https://shop.example/other-review", vOtherBrand.id, 1_000_000, {
        status: MatchStatus.REVIEW,
      });
      await addOffer("https://shop.example/solo", solo.id, 3_100_000);

      // Ungrouped list stays unchanged (4 separate rows, no variants or price fields).
      const ungrouped = await partService.list({}, Products.RAM);
      expect(ungrouped.total).toBe(4);
      expect(ungrouped.list).toHaveLength(4);
      expect(ungrouped.list[0]).not.toHaveProperty("variants");
      expect(ungrouped.list[0]).not.toHaveProperty("price");

      // Grouped list sorted by price puts groupA (2.9M), solo (3.1M), then unpriced vOtherBrand.
      const grouped = await partService.list(
        { group: "true", sort_key: "price", sort_order: "asc" },
        Products.RAM
      );
      expect(grouped.total).toBe(3);
      expect(grouped.list.map((row: any) => [row.id, row.name, row.variants, row.price])).toEqual([
        [v1.id, groupA, 2, 2_900_000],
        [solo.id, groupB, 1, 3_100_000],
        [vOtherBrand.id, `${groupA} F5-6000J3636F16GX2-OTHER`, 1, null],
      ]);

      // Price filter applies before grouping: only v1 (3.5M) matches price_min=3.2M.
      const filtered = await partService.list(
        { group: "true", price_min: "3200000" },
        Products.RAM
      );
      expect(filtered.total).toBe(1);
      expect(filtered.list).toMatchObject([
        { id: v1.id, name: groupA, variants: 1, price: 3_500_000 },
      ]);

      // The brand, the series and the search name columns which only the models know by attribute.
      const gskill = await PartInformation.findByPk(v1.id);
      for (const options of [{ brand: String(gskill.brandId) }, { q: "Trident" }]) {
        const narrowed = await partService.list({ group: "true", ...options }, Products.RAM);
        expect(narrowed.total).toBeGreaterThan(0);
        expect(narrowed.list.map((row: any) => row.id)).toContain(v1.id);
      }

      // Detail adds variant_group and variants (including self, sorted by code_name) for 2+ parts.
      const detail = await partService.get(v2.id, Products.RAM);
      expect(detail.variant_group).toBe(groupA);
      expect(detail.variants).toEqual([
        {
          id: v1.id,
          slug: v1.slug,
          code_name: "F5-6000J3636F16GX2-TZ5RA",
          latency: [36, 36, 36, 96],
          voltage: 1.35,
          price: 3_500_000,
        },
        {
          id: v2.id,
          slug: v2.slug,
          code_name: "F5-6000J3636F16GX2-TZ5RB",
          latency: [36, 38, 38, 96],
          voltage: 1.4,
          price: 2_900_000,
        },
      ]);

      // Detail omits variant_group and variants for single-part groups and null-group RAM.
      for (const id of [solo.id, vOtherBrand.id]) {
        const single = await partService.get(id, Products.RAM);
        expect(single).not.toHaveProperty("variant_group");
        expect(single).not.toHaveProperty("variants");
      }

      // Hook updates variant_group when saving with explicit fields (e.g. rename-parts).
      const instance = await PartInformation.findByPk(v1.id, {
        include: ["brandRelation", "seriesRelation"],
      });
      instance.name = `${groupB} F5-6000J3636F16GX2-TZ5RA`;
      await instance.save({ fields: ["name", "slug"] });
      expect((await PartInformation.findByPk(v1.id)).variant_group).toBe(groupB);
    } finally {
      await RetailProduct.destroy({ where: {} });
      for (const part of created) {
        await crudService.delete(part.id);
      }
    }
  });
});
