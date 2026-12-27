import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel as InjectMongooseModel } from "@nestjs/mongoose";
import { InjectModel } from "@nestjs/sequelize";
import {
  CrawledPart,
  CrawlIngestItem,
  CrawlSchedule,
  CrawlStartPayload,
  ScraperInfo,
  CrawlerSession,
  Products,
  CrawlProcessLog as CrawlTrace,
  CrawlTraceQuery,
} from "@pc-builder/shared/crawler";
import { normalizeDomain } from "@pc-builder/shared/part/mapper/utils";
import { Model } from "mongoose";
import { Op } from "sequelize";
import { RetailService } from "src/retail/retail.service";
import { CRAWLER_TOKEN_HEADER } from "src/utils/internal/internal.guard";

import CrawlProcessLog from "@/models/crawler/CrawlProcessLog.entity";
import PartInformation from "@/models/parts/PartInformation.entity";

import { RawPartClass } from "./entities/RawPart.entity";
import { saveRawParts } from "./raw-parts";

/** The longest text of a column. */
const MAX_LENGTH = 255;

const DAY = 24 * 60 * 60 * 1000;

/** How long the logs of the crawls are kept. */
const TRACE_RETENTION = 14 * DAY;

/** Replace the halves of characters, left where a page was cut: MySQL refuses them in JSON. */
const wellFormed = (traces: CrawlTrace[]): CrawlTrace[] =>
  JSON.parse(
    JSON.stringify(traces, (_key, value) =>
      typeof value === "string" ? value.replace(/\p{Surrogate}/gu, "\ufffd") : value
    )
  );

@Injectable()
export class CrawlerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(CrawlerService.name);
  private readonly crawlerServiceUrl: string;
  private cleanup?: NodeJS.Timeout;

  constructor(
    private readonly configService: ConfigService,
    private readonly retailService: RetailService,
    @InjectModel(CrawlProcessLog)
    private readonly crawlLogModel: typeof CrawlProcessLog,
    @InjectModel(PartInformation)
    private readonly partModel: typeof PartInformation,
    @InjectMongooseModel(RawPartClass.name)
    private readonly rawPartModel: Model<RawPartClass>
  ) {
    this.crawlerServiceUrl =
      this.configService.get<string>("CRAWLER_SERVICE_URL") || "http://crawler:5001";
  }

  /** Delete the old logs now, once the migrations have run, then every day. */
  async onApplicationBootstrap() {
    this.cleanup = setInterval(() => this.deleteOldTraces(), DAY);
    this.cleanup.unref();
    await this.deleteOldTraces();
  }

  onModuleDestroy() {
    clearInterval(this.cleanup);
  }

  /** A failure is only logged: the next run deletes what is left. */
  async deleteOldTraces() {
    try {
      const count = await this.crawlLogModel.destroy({
        where: { createdAt: { [Op.lt]: new Date(Date.now() - TRACE_RETENTION) } },
      });
      if (count > 0) this.logger.log(`Deleted ${count} old crawl trace logs.`);
    } catch (err: any) {
      this.logger.error(`Failed to delete the old crawl trace logs: ${err.message}`, err.stack);
    }
  }

  // Bulk save crawled results to database
  async ingestProducts(items: CrawlIngestItem[]): Promise<{ count: number }> {
    if (!items || !Array.isArray(items) || items.length === 0) {
      return { count: 0 };
    }

    this.logger.debug(`Ingesting batch of ${items.length} crawled products.`);

    const records = items.map((item) => {
      const { result, info } = item;
      const link = result.link as string;

      return {
        link,
        // Not from the crawled page, which can be on another host than the shop.
        retailer: normalizeDomain(new URL(link || info.url).hostname),
        product: info.product,
        name: result.name as string,
        price: Number(result.price) || 0,
        // One long address must not lose the whole batch.
        img: result.img && result.img.length <= MAX_LENGTH ? result.img : null,
        availability: Boolean(result.availability),
      };
    });

    try {
      await this.retailService.save(records);
      return { count: records.length };
    } catch (err: any) {
      this.logger.error(`Failed to bulk upsert crawled products: ${err.message}`, err.stack);
      throw new InternalServerErrorException(`Database ingestion failed: ${err.message}`);
    }
  }

  /** Keep the parts of the brands until `export-crawled` gives them to the mappers. */
  async ingestParts(parts: CrawledPart[]): Promise<{ count: number }> {
    if (parts.length > 0) await saveRawParts(this.rawPartModel, parts);
    return { count: parts.length };
  }

  // Proxy helpers to communicate with the Express crawler service
  private async callCrawler(endpoint: string, method: "GET" | "POST", body?: any): Promise<any> {
    const url = `${this.crawlerServiceUrl}${endpoint}`;
    try {
      const response = await fetch(url, {
        method,
        headers: {
          [CRAWLER_TOKEN_HEADER]: this.configService.get<string>("CRAWLER_INGEST_TOKEN") ?? "",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`Crawler service returned error status ${response.status}: ${errorText}`);
        throw new BadRequestException(`Crawler service error: ${response.statusText}`);
      }

      return await response.json();
    } catch (err: any) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      this.logger.error(
        `Failed to connect to crawler service at ${url}: ${err.message}`,
        err.stack
      );
      throw new InternalServerErrorException(`Crawler service unreachable: ${err.message}`);
    }
  }

  async listScrapers(): Promise<ScraperInfo[]> {
    return this.callCrawler("/scrapers", "GET");
  }

  async startCrawl(
    payload: CrawlStartPayload
  ): Promise<{ message: string; session: CrawlerSession }> {
    return this.callCrawler("/start", "POST", payload);
  }

  /** The pages of the parts which are saved or wait to be, which a crawl can leave out. */
  async knownParts(): Promise<string[]> {
    const [parts, waiting] = await Promise.all([
      this.partModel.findAll({
        attributes: ["url"],
        where: { url: { [Op.ne]: null } },
        raw: true,
      }),
      this.rawPartModel.distinct("url"),
    ]);
    return [
      ...new Set([...parts.map(({ url }) => url!), ...waiting.filter((url) => url !== null)]),
    ];
  }

  async stopCrawl(name: string): Promise<{ message: string; session: CrawlerSession }> {
    return this.callCrawler("/stop", "POST", { name });
  }

  async getCrawlStatus(): Promise<CrawlerSession[]> {
    return this.callCrawler("/status", "GET");
  }

  async getSchedule(): Promise<CrawlSchedule> {
    return this.callCrawler("/schedule", "GET");
  }

  async testCrawl(
    name: string,
    product: Products
  ): Promise<{ success: boolean; count: number; items: any[] }> {
    return this.callCrawler("/test", "POST", { name, product });
  }

  async extractUrl(
    name: string,
    url: string,
    product: Products
  ): Promise<{ success: boolean; count: number; items: any[] }> {
    return this.callCrawler("/extract", "POST", { name, url, product });
  }

  async ingestCrawlTraces(traces: CrawlTrace[]): Promise<{ count: number }> {
    if (!traces || !Array.isArray(traces) || traces.length === 0) {
      return { count: 0 };
    }
    this.logger.debug(`Ingesting batch of ${traces.length} crawl trace logs.`);
    try {
      await this.crawlLogModel.bulkCreate(wellFormed(traces));
      return { count: traces.length };
    } catch (err: any) {
      this.logger.error(`Failed to bulk save crawl trace logs: ${err.message}`, err.stack);
      throw new InternalServerErrorException(`Trace ingestion failed: ${err.message}`);
    }
  }

  async getCrawlTraces({ page, limit, ...filters }: CrawlTraceQuery) {
    const where = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

    try {
      const [list, total] = await Promise.all([
        this.crawlLogModel.findAll({
          where,
          order: [
            ["createdAt", "DESC"],
            ["id", "DESC"],
          ],
          offset: (page - 1) * limit,
          limit,
        }),
        this.crawlLogModel.count({ where }),
      ]);

      return {
        list,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (err: any) {
      this.logger.error(`Failed to query crawl trace logs: ${err.message}`, err.stack);
      throw new InternalServerErrorException(`Failed to retrieve trace logs: ${err.message}`);
    }
  }
}
