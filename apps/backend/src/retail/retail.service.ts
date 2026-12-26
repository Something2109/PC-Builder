import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import * as API from "@pc-builder/shared/API";
import { Products } from "@pc-builder/shared/part";
import { normalizeDomain } from "@pc-builder/shared/part/mapper/utils";
import { cheapestByDay, PriceHistory } from "@pc-builder/shared/retailer/history";
import { CatalogPart, PartMatcher } from "@pc-builder/shared/retailer/matcher";
import {
  DECIDED_STATUSES,
  MatchStatus,
  PRICE_DAYS,
  PUBLIC_STATUSES,
  RetailDecision,
  RetailImportItem,
  RetailImportResult,
  RetailOffers,
  RetailProductRecord,
  RetailProductType,
  RetailQuery,
} from "@pc-builder/shared/retailer/Product";
import { Op, WhereOptions } from "sequelize";

import BrandModel from "@/models/parts/Brand.entity";
import PartInformation from "@/models/parts/PartInformation.entity";
import RetailPrice from "@/models/sellers/RetailPrice.entity";
import RetailProduct from "@/models/sellers/SellerProduct.entity";

type Part = CatalogPart & { slug: string };
type Match = Pick<RetailProduct, "status" | "partId">;

export type CrawledProduct = Omit<RetailProductType, "img"> & {
  img: string | null;
  retailer: string;
  product: Products;
};

/** A crawl sends many batches: the catalog is read once for them all. */
const CATALOG_AGE = 5 * 60 * 1000;
const REMATCH_BATCH = 500;

/** Keeps the products of the shops, and links them to the parts of the catalog. */
@Injectable()
export class RetailService {
  private readonly matchers = new Map<
    Products,
    { matcher: Promise<PartMatcher<Part>>; expires: number }
  >();

  constructor(
    @InjectModel(RetailProduct)
    private readonly retailModel: typeof RetailProduct,
    @InjectModel(PartInformation)
    private readonly partModel: typeof PartInformation,
    @InjectModel(RetailPrice)
    private readonly priceModel: typeof RetailPrice
  ) {}

  /** Save a list of prices, as a crawl of the shops would. */
  async import(items: RetailImportItem[]): Promise<RetailImportResult> {
    return this.save(
      items.map((item) => ({
        ...item,
        img: null,
        retailer: normalizeDomain(new URL(item.link).hostname),
      })),
      // A list has no pictures: keep the ones of the crawler.
      { keepImages: true }
    );
  }

  /** Save the products of the shops. The answers of a person are kept. */
  async save(items: CrawledProduct[], { keepImages = false } = {}): Promise<RetailImportResult> {
    const stored = await this.retailModel.findAll({
      where: { link: items.map(({ link }) => link) },
    });
    const known = new Map(stored.map((row) => [row.link, row]));

    const records: (CrawledProduct & Match)[] = [];
    for (const item of items) {
      const row = known.get(item.link);
      const { status, partId } =
        row && DECIDED_STATUSES.includes(row.status) ? row : await this.match(item);
      records.push({ ...item, status, partId });
    }

    // Only the changes: most prices are the same from one crawl to the next.
    const recordedAt = new Date();
    const changes = [...new Map(items.map((item) => [item.link, item])).values()]
      .filter(({ link, price, availability }) => {
        const row = known.get(link);
        return !row || row.price !== price || row.availability !== availability;
      })
      .map(({ link, price, availability }) => ({ link, price, availability, recordedAt }));

    // Together, or a change which was not recorded would never be seen again.
    await this.retailModel.sequelize!.transaction(async (transaction) => {
      // INSERT ... ON DUPLICATE KEY UPDATE in MySQL
      await this.retailModel.bulkCreate(records, {
        updateOnDuplicate: [
          ...(["retailer", "name", "price", "availability"] as const),
          ...(keepImages ? [] : (["img"] as const)),
          ...(["product", "status", "partId"] as const),
          // Sequelize leaves it out of an update: the price would keep its first date.
          "updatedAt",
        ],
        transaction,
      });
      if (changes.length) {
        await this.priceModel.bulkCreate(changes, { ignoreDuplicates: true, transaction });
      }
    });

    const counts = Object.fromEntries(
      Object.values(MatchStatus).map((status) => [status, 0])
    ) as RetailImportResult;
    records.forEach(({ status }) => counts[status]++);
    return counts;
  }

  async list(
    { status, product, name }: RetailQuery,
    params: Record<string, string | string[]>
  ): Promise<API.TablePage<RetailProductRecord>> {
    const { page, limit } = API.toPageOptions(params);
    const where: WhereOptions = {
      ...(status && { status }),
      ...(product && { product }),
      ...(name && { name: { [Op.substring]: name } }),
    };

    const { rows, count } = await this.retailModel.findAndCountAll({
      where,
      include: [
        {
          model: this.partModel.unscoped() as typeof PartInformation,
          attributes: ["id", "name", "slug"],
        },
      ],
      limit,
      offset: (page - 1) * limit,
      order: [
        ["updatedAt", "DESC"],
        ["link", "ASC"],
      ],
    });

    return {
      data: await Promise.all(rows.map((row) => this.toRecord(row))),
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    };
  }

  /** Where the parts are sold: in stock first, then the cheapest. */
  async offers(partIds: string[]): Promise<RetailOffers> {
    const rows = await this.retailModel.findAll({
      // The crawler saves 0 when a shop shows no price.
      where: { partId: partIds, status: PUBLIC_STATUSES, price: { [Op.gt]: 0 } },
      order: [
        ["availability", "DESC"],
        ["price", "ASC"],
        ["link", "ASC"],
      ],
    });

    const oldest = Date.now() - PRICE_DAYS * 24 * 60 * 60 * 1000;
    const offers: RetailOffers = {};
    for (const { partId, name, price, link, availability, retailer, updatedAt } of rows) {
      if (!partId) continue;
      const readAt = updatedAt as Date;
      (offers[partId] ??= []).push({
        ...{ name, price, link, retailer },
        availability: availability && readAt.getTime() > oldest,
        updatedAt: readAt.toISOString(),
      });
    }
    // The old prices go after the ones in stock. The rest keeps its order.
    for (const list of Object.values(offers)) {
      list.sort((a, b) => Number(b.availability) - Number(a.availability));
    }
    return offers;
  }

  /** The cheapest price in stock of a part, day by day. */
  async history(partId: string): Promise<PriceHistory> {
    const products = await this.retailModel.findAll({
      where: { partId, status: PUBLIC_STATUSES },
      attributes: ["link", "updatedAt"],
    });
    if (!products.length) return { points: [], until: null };

    const changes = await this.priceModel.findAll({
      where: { link: products.map(({ link }) => link) },
      order: [["recordedAt", "ASC"]],
    });
    return cheapestByDay(
      changes,
      products.map(({ link, updatedAt }) => ({ link, readAt: updatedAt as Date }))
    );
  }

  /** Keep the answer of a person. */
  async decide({ link, partId }: RetailDecision): Promise<void> {
    const row = await this.retailModel.findByPk(link);
    if (!row) throw new NotFoundException("Product not found");

    if (partId) {
      const part = await this.partModel.unscoped().findByPk(partId, { attributes: ["id", "part"] });
      if (!part || (part.part as string) !== row.product) {
        throw new BadRequestException("This part cannot be the product.");
      }
    }

    // Silent: the date is the one of the price.
    await row.update(
      { partId, status: partId ? MatchStatus.APPROVED : MatchStatus.REJECTED },
      { silent: true }
    );
  }

  /** Match again what no person answered, for example after new parts were added. */
  async rematch(): Promise<{ checked: number; changed: number }> {
    this.matchers.clear();

    let checked = 0;
    let changed = 0;
    let last = "";
    for (;;) {
      const rows: RetailProduct[] = await this.retailModel.findAll({
        where: {
          link: { [Op.gt]: last },
          [Op.or]: [
            { status: { [Op.notIn]: DECIDED_STATUSES } },
            // Its part was deleted.
            { status: MatchStatus.APPROVED, partId: null },
          ],
        },
        order: [["link", "ASC"]],
        limit: REMATCH_BATCH,
      });
      if (!rows.length) return { checked, changed };

      for (const row of rows) {
        const match = await this.match(row);
        if (match.status === row.status && match.partId === row.partId) continue;
        await row.update(match, { silent: true });
        changed++;
      }
      checked += rows.length;
      last = rows[rows.length - 1].link;
    }
  }

  private async match({ product, name }: Pick<RetailProduct, "product" | "name">): Promise<Match> {
    if (!product) return { status: MatchStatus.UNMATCHED, partId: null };

    const { match, candidates } = (await this.getMatcher(product)).match(name);
    if (match) return { status: MatchStatus.MATCHED, partId: match.id };
    return {
      status: candidates.length ? MatchStatus.REVIEW : MatchStatus.UNMATCHED,
      partId: null,
    };
  }

  private async toRecord(row: RetailProduct): Promise<RetailProductRecord> {
    const { link, name, price, img, availability, retailer, product, status, part } = row;
    const candidates = product ? (await this.getMatcher(product)).match(name).candidates : [];

    return {
      ...{ link, name, price, img, availability, retailer, product, status },
      part: part ? { id: part.id, name: part.name, slug: part.slug } : null,
      candidates: candidates.map(({ part: { id, name, slug }, score }) => ({
        ...{ id, name, slug, score },
      })),
    };
  }

  private getMatcher(product: Products): Promise<PartMatcher<Part>> {
    const known = this.matchers.get(product);
    if (known && known.expires > Date.now()) return known.matcher;

    const matcher = this.loadMatcher(product);
    this.matchers.set(product, { matcher, expires: Date.now() + CATALOG_AGE });
    // A failure must not stay for the next ones.
    matcher.catch(() => this.matchers.delete(product));
    return matcher;
  }

  private async loadMatcher(product: Products): Promise<PartMatcher<Part>> {
    const parts = await this.partModel.unscoped().findAll({
      where: { part: product },
      attributes: ["id", "name", "code_name", "slug"],
      include: [{ model: BrandModel, attributes: ["name"] }],
    });

    return new PartMatcher(
      product,
      parts.map(({ id, name, code_name, slug, brandRelation }) => ({
        ...{ id, name, code_name, slug, brand: brandRelation?.name },
      }))
    );
  }
}
