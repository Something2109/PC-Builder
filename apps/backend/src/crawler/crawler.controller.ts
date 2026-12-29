import { Controller, Get, Post, Body, Query, UseGuards } from "@nestjs/common";
import {
  CrawlStartPayload,
  CrawlStopPayload,
  CrawlTestPayload,
  CrawlExtractPayload,
  CrawlIngestPayload,
  CrawledPartsPayload,
  CrawledPartsSchema,
  CrawlStartSchema,
  CrawlStopSchema,
  CrawlTestSchema,
  CrawlExtractSchema,
  CrawlIngestSchema,
  CrawlTraceIngestSchema,
  CrawlTraceIngestPayload,
  CrawlTraceQuerySchema,
  CrawlTraceQuery,
} from "@pc-builder/shared/crawler";
import { Roles } from "@pc-builder/shared/user";
import { InternalServiceGuard } from "src/utils/internal/internal.guard";
import { Role } from "src/utils/role/role.decorator";

import { CrawlerService } from "./crawler.service";

@Controller("crawler")
export class CrawlerController {
  constructor(private readonly crawlerService: CrawlerService) {}

  // 1. Ingest crawled results (Internal endpoint, used by the Express crawler service)
  // The crawler has no session: it is protected by the shared crawler token instead
  @Post("ingest")
  @UseGuards(InternalServiceGuard)
  async ingest(@Body({ schema: CrawlIngestSchema }) body: CrawlIngestPayload) {
    return this.crawlerService.ingestProducts(body.items);
  }

  // Keep the parts of the brands as they are (Internal endpoint, protected like /ingest)
  @Post("parts")
  @UseGuards(InternalServiceGuard)
  async ingestParts(@Body({ schema: CrawledPartsSchema }) body: CrawledPartsPayload) {
    return this.crawlerService.ingestParts(body.parts);
  }

  // GET /crawler/known - The pages of the saved parts (Internal endpoint, protected like /ingest)
  @Get("known")
  @UseGuards(InternalServiceGuard)
  async getKnownParts() {
    return this.crawlerService.knownParts();
  }

  // 2. GET /crawler/scrapers - List all scrapers
  @Get("scrapers")
  @Role(Roles.ADMIN)
  async getScrapers() {
    return this.crawlerService.listScrapers();
  }

  // 3. POST /crawler/start - Start crawling
  @Post("start")
  @Role(Roles.ADMIN)
  async startCrawl(@Body({ schema: CrawlStartSchema }) body: CrawlStartPayload) {
    return this.crawlerService.startCrawl(body);
  }

  // 4. POST /crawler/stop - Stop crawling
  @Post("stop")
  @Role(Roles.ADMIN)
  async stopCrawl(@Body({ schema: CrawlStopSchema }) body: CrawlStopPayload) {
    return this.crawlerService.stopCrawl(body.name);
  }

  // 5. GET /crawler/status - Monitor progress
  @Get("status")
  @Role(Roles.ADMIN)
  async getStatus() {
    return this.crawlerService.getCrawlStatus();
  }

  // GET /crawler/schedule - When the shops are crawled by themselves
  @Get("schedule")
  @Role(Roles.ADMIN)
  async getSchedule() {
    return this.crawlerService.getSchedule();
  }

  // 6. POST /crawler/test - Test a scraper on page 1
  @Post("test")
  @Role(Roles.ADMIN)
  async testCrawl(@Body({ schema: CrawlTestSchema }) body: CrawlTestPayload) {
    return this.crawlerService.testCrawl(body.name, body.product);
  }

  // 7. POST /crawler/extract - Extract manually from URL
  @Post("extract")
  @Role(Roles.ADMIN)
  async extractUrl(@Body({ schema: CrawlExtractSchema }) body: CrawlExtractPayload) {
    return this.crawlerService.extractUrl(body.name, body.url, body.product);
  }

  // 8. Ingest crawl trace logs (Internal endpoint, protected like /ingest)
  @Post("trace")
  @UseGuards(InternalServiceGuard)
  async ingestTrace(@Body({ schema: CrawlTraceIngestSchema }) body: CrawlTraceIngestPayload) {
    return this.crawlerService.ingestCrawlTraces(body.traces);
  }

  // 9. GET /crawler/traces - Query crawl trace logs (Admin only)
  @Get("traces")
  @Role(Roles.ADMIN)
  async getTraces(@Query({ schema: CrawlTraceQuerySchema }) query: CrawlTraceQuery) {
    return this.crawlerService.getCrawlTraces(query);
  }
}
