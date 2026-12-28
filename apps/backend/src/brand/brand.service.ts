import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import * as API from "@pc-builder/shared/API";
import {
  BrandDetail,
  BrandSummary,
  KindCount,
  Reference,
  SeriesDetail,
  withSlugs,
} from "@pc-builder/shared/part/brand";
import { QueryTypes } from "sequelize";

import { Tables } from "@/models/interface";
import BrandModel from "@/models/parts/Brand.entity";
import SeriesModel from "@/models/parts/Series.entity";
import { isLive } from "@/models/sellers/live";

import { CreateBrandDto, UpdateBrandDto } from "./dto/brand.dto";

/** Counts parts, and the ones in stock. MySQL gives a sum as text. */
const COUNTS =
  "COUNT(*) AS `total`, SUM(EXISTS (" +
  `SELECT 1 FROM \`${Tables.RETAIL_PRODUCT}\` WHERE \`part_id\` = \`p\`.\`id\` AND ${isLive()}` +
  ")) AS `inStock`";

/** The largest kind first. */
const toKinds = (rows: Counted<{ part: KindCount["part"] }>[]): KindCount[] =>
  rows
    .map((row) => ({ part: row.part, ...toCounts(row) }))
    .sort((a, b) => b.total - a.total || a.part.localeCompare(b.part));

type Counted<T> = T & { total: number | string; inStock: number | string };

const toCounts = ({ total, inStock }: Counted<unknown>) => ({
  total: Number(total),
  inStock: Number(inStock),
});

@Injectable()
export class BrandService {
  constructor(
    @InjectModel(BrandModel)
    private readonly brandModel: typeof BrandModel,
    @InjectModel(SeriesModel)
    private readonly seriesModel: typeof SeriesModel
  ) {}

  async list(options: API.PageOptions) {
    const validSortFields = ["id", "name", "logo_url"];
    const order: [string, string][] | undefined =
      options.sort_key && validSortFields.includes(options.sort_key)
        ? [[options.sort_key, options.sort_order || "asc"]]
        : undefined;

    return await this.brandModel.findAll({
      offset: (options.page - 1) * options.limit,
      limit: options.limit,
      order,
    });
  }

  async get(id: number) {
    const brand = await this.brandModel.findByPk(id);
    if (!brand) {
      throw new NotFoundException(`Brand with ID ${id} not found`);
    }
    return brand;
  }

  /** The brands with parts, by name. */
  async catalog(): Promise<BrandSummary[]> {
    const [brands, rows] = await Promise.all([
      this.findBrands(),
      this.count<{ brandId: number; part: KindCount["part"] }>(
        "`brand_id` AS `brandId`, `part`",
        "`brand_id` IS NOT NULL",
        "`brand_id`, `part`"
      ),
    ]);

    return brands
      .map((brand) => ({
        ...brand,
        kinds: toKinds(rows.filter((row) => row.brandId === brand.id)),
      }))
      .filter(({ kinds }) => kinds.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** A brand by its address, with its series: the ones in stock first, then the largest. */
  async catalogBrand(slug: string): Promise<BrandDetail> {
    const brand = await this.findBrand(slug);
    const [kinds, series, counts] = await Promise.all([
      this.countKinds("`brand_id` = :brand", { brand: brand.id }),
      this.findSeries(brand.id),
      this.count<{ id: number }>(
        "`series_id` AS `id`",
        "`brand_id` = :brand AND `series_id` IS NOT NULL",
        "`series_id`",
        { brand: brand.id }
      ),
    ]);
    const countOf = new Map(counts.map((row) => [row.id, toCounts(row)]));

    return {
      ...brand,
      kinds,
      series: series
        .flatMap((row) => {
          const count = countOf.get(row.id);
          return count ? [{ ...row, ...count }] : [];
        })
        .sort(
          (a, b) =>
            Number(b.inStock > 0) - Number(a.inStock > 0) ||
            b.total - a.total ||
            a.name.localeCompare(b.name)
        ),
    };
  }

  /** A series of a brand by its address. One without parts has no page. */
  async catalogSeries(brandSlug: string, slug: string): Promise<SeriesDetail> {
    const brand = await this.findBrand(brandSlug);
    const series = (await this.findSeries(brand.id)).find((row) => row.slug === slug);
    const kinds = series
      ? await this.countKinds("`brand_id` = :brand AND `series_id` = :series", {
          brand: brand.id,
          series: series.id,
        })
      : [];
    if (!series || kinds.length === 0) throw new NotFoundException("Series not found");

    return { ...series, brand, kinds };
  }

  /** The brand and the series of a part, with the addresses of their pages. */
  async refer(part: {
    brandId: number | null;
    seriesId: number | null;
    series: string | null;
  }): Promise<{ brand: Reference | null; series: Reference | null }> {
    const { brandId, seriesId, series: name } = part;
    // An address depends on the other names: see withSlugs
    const [brands, series] = await Promise.all([
      brandId ? this.findBrands() : [],
      brandId && seriesId ? this.findSeries(brandId) : [],
    ]);

    return {
      brand: brands.find((row) => row.id === brandId) ?? null,
      series:
        series.find((row) => row.id === seriesId) ??
        (seriesId && name ? { id: seriesId, name, slug: null } : null),
    };
  }

  private async findBrands() {
    const rows = await this.brandModel.findAll({ attributes: ["id", "name"] });
    return withSlugs(rows.map(({ id, name }) => ({ id, name })));
  }

  private async findBrand(slug: string) {
    const brand = (await this.findBrands()).find((row) => row.slug === slug);
    if (!brand) throw new NotFoundException("Brand not found");
    return brand;
  }

  private async findSeries(brandId: number) {
    const rows = await this.seriesModel.findAll({ where: { brandId }, attributes: ["id", "name"] });
    return withSlugs(rows.map(({ id, name }) => ({ id, name })));
  }

  private async countKinds(where: string, replacements: Record<string, number>) {
    return toKinds(
      await this.count<{ part: KindCount["part"] }>("`part`", where, "`part`", replacements)
    );
  }

  /** Count the parts of each group. The values of a visitor go in the replacements only. */
  private async count<T extends object>(
    columns: string,
    where: string,
    group: string,
    replacements: Record<string, number> = {}
  ): Promise<Counted<T>[]> {
    return await this.brandModel.sequelize!.query<Counted<T>>(
      `SELECT ${columns}, ${COUNTS} FROM \`${Tables.PART}\` AS \`p\` WHERE ${where} GROUP BY ${group}`,
      { type: QueryTypes.SELECT, replacements }
    );
  }

  async create(dto: CreateBrandDto) {
    try {
      return await this.brandModel.create(dto as any);
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  async update(id: number, dto: UpdateBrandDto) {
    const brand = await this.get(id);
    try {
      await brand.update(dto as any);
      return brand;
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  async delete(id: number) {
    const brand = await this.get(id);
    await brand.destroy();
    return { success: true };
  }
}
