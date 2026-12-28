import { NotFoundException } from "@nestjs/common";

import BrandModel from "@/models/parts/Brand.entity";
import SeriesModel from "@/models/parts/Series.entity";

import { BrandService } from "./brand.service";

const BRANDS = [
  { id: 2, name: "G.Skill" },
  { id: 1, name: "AMD" },
  { id: 3, name: "G Skill" },
  { id: 4, name: "Empty" },
];

describe("BrandService", () => {
  const query = jest.fn();
  const brands = { findAll: jest.fn(), sequelize: { query } };
  const series = { findAll: jest.fn() };
  let service: BrandService;

  beforeEach(() => {
    jest.resetAllMocks();
    brands.findAll.mockResolvedValue(BRANDS);
    series.findAll.mockResolvedValue([]);
    service = new BrandService(
      brands as unknown as typeof BrandModel,
      series as unknown as typeof SeriesModel
    );
  });

  it("lists the brands with parts, the largest kind first", async () => {
    query.mockResolvedValue([
      { brandId: 2, part: "psu", total: 7, inStock: "0" },
      { brandId: 2, part: "ram", total: 1855, inStock: "26" },
      { brandId: 1, part: "cpu", total: 890, inStock: "24" },
    ]);

    expect(await service.catalog()).toEqual([
      { id: 1, name: "AMD", slug: "amd", kinds: [{ part: "cpu", total: 890, inStock: 24 }] },
      {
        ...{ id: 2, name: "G.Skill", slug: "g-skill" },
        kinds: [
          { part: "ram", total: 1855, inStock: 26 },
          { part: "psu", total: 7, inStock: 0 },
        ],
      },
    ]);
  });

  it("counts only the sure prices in stock which were read lately", async () => {
    query.mockResolvedValue([]);
    await service.catalog();

    const [sql] = query.mock.calls[0];
    expect(sql).toContain("`availability` = 1");
    expect(sql).toContain("`price` > 0");
    expect(sql).toContain("INTERVAL 14 DAY");
    expect(sql).toContain("`status` IN ('matched', 'approved')");
  });

  it("gives a brand without parts, with the id as address when another one has its slug", async () => {
    query.mockResolvedValue([]);

    expect(await service.catalogBrand("3")).toEqual({
      ...{ id: 3, name: "G Skill", slug: "3" },
      ...{ kinds: [], series: [] },
    });
    expect((await service.catalogBrand("g-skill")).id).toBe(2);
  });

  it("puts the series in stock first, then the largest, without the empty ones", async () => {
    series.findAll.mockResolvedValue([
      { id: 10, name: "Legacy Intel® Core™ Processors" },
      { id: 11, name: "Small" },
      { id: 12, name: "Medium" },
      { id: 13, name: "Without parts" },
    ]);
    query.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { id: 11, total: 2, inStock: "1" },
      { id: 12, total: 5, inStock: "0" },
      { id: 10, total: 338, inStock: "0" },
    ]);

    const brand = await service.catalogBrand("amd");
    expect(brand.series.map(({ slug, total, inStock }) => [slug, total, inStock])).toEqual([
      ["small", 2, 1],
      ["legacy-intel-core-processors", 338, 0],
      ["medium", 5, 0],
    ]);
  });

  it("gives a series of a brand", async () => {
    series.findAll.mockResolvedValue([{ id: 10, name: "Ryzen 5000 Series" }]);
    query.mockResolvedValue([{ part: "cpu", total: 46, inStock: "6" }]);

    expect(await service.catalogSeries("amd", "ryzen-5000-series")).toEqual({
      ...{ id: 10, name: "Ryzen 5000 Series", slug: "ryzen-5000-series" },
      brand: { id: 1, name: "AMD", slug: "amd" },
      kinds: [{ part: "cpu", total: 46, inStock: 6 }],
    });
    // Only the series of this brand are read.
    expect(series.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: { brandId: 1 } }));
  });

  describe("the brand and the series of a part", () => {
    const amd = { id: 1, name: "AMD", slug: "amd" };

    it("have their addresses, without counting the parts", async () => {
      series.findAll.mockResolvedValue([{ id: 10, name: "Ryzen 5000 Series" }]);

      const part = { brandId: 1, seriesId: 10, series: "Ryzen 5000 Series" };
      expect(await service.refer(part)).toEqual({
        brand: amd,
        series: { id: 10, name: "Ryzen 5000 Series", slug: "ryzen-5000-series" },
      });
      expect(query).not.toHaveBeenCalled();
    });

    it("are null when the part has none, and nothing is read for them", async () => {
      expect(await service.refer({ brandId: null, seriesId: null, series: null })).toEqual({
        ...{ brand: null, series: null },
      });
      expect(brands.findAll).not.toHaveBeenCalled();

      const part = { brandId: 1, seriesId: null, series: null };
      expect(await service.refer(part)).toEqual({ brand: amd, series: null });
      expect(series.findAll).not.toHaveBeenCalled();
    });

    it("have no address for a series of another brand, which has no page here", async () => {
      const part = { brandId: 1, seriesId: 99, series: "Core i9" };
      expect(await service.refer(part)).toEqual({
        brand: amd,
        series: { id: 99, name: "Core i9", slug: null },
      });
    });
  });

  it("does not find an unknown brand, an unknown series, or one without parts", async () => {
    series.findAll.mockResolvedValue([{ id: 10, name: "Empty series" }]);
    query.mockResolvedValue([]);

    await expect(service.catalogBrand("nothing")).rejects.toThrow(NotFoundException);
    await expect(service.catalogSeries("nothing", "x")).rejects.toThrow(NotFoundException);
    await expect(service.catalogSeries("amd", "x")).rejects.toThrow(NotFoundException);
    await expect(service.catalogSeries("amd", "empty-series")).rejects.toThrow(NotFoundException);
  });
});
