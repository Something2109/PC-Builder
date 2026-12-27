import {
  ScraperType,
  CrawlState,
  CrawlStartSchema,
  CrawlStopSchema,
  CrawlTestSchema,
  CrawlExtractSchema,
  Products,
} from "@pc-builder/shared";
import express, { Request, Response } from "express";
import { ZodError } from "zod";

import { BACKEND_URL, backendHeaders, fetchWithRetry, logFailedResponse } from "./backend-client";
import { ScraperRegistry } from "./core/registry";
import { CrawlStream } from "./core/stream";
import { saveKnownParts } from "./known-parts";
import { crawlInTurn, readSchedule, startSchedule } from "./schedule";
import { requireServiceToken } from "./service-auth";
import { activeSessions, isCrawling, startSession } from "./sessions";
import { HybridCrawlCache } from "./storage/cache";
import { pruneOldLogs } from "./telemetry/log-files";
import { APIWebsiteInfo, RequestOptions } from "./types/interface";

const app = express();
const PORT = process.env.PORT || 5001;
app.use(requireServiceToken());
app.use(express.json());

// 1. GET /scrapers - List available scrapers
app.get("/scrapers", (req: Request, res: Response) => {
  try {
    const list = ScraperRegistry.list().map(({ name, domain, type, supportedProducts }) => ({
      name,
      domain,
      type,
      supportedProducts,
    }));
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /start - Start crawling session
app.post("/start", async (req: Request, res: Response) => {
  try {
    const { name, products, skipKnown } = CrawlStartSchema.parse(req.body);

    const scraper = ScraperRegistry.findByName(name);

    if (!scraper) {
      return res.status(404).json({ error: `Scraper '${name}' not found` });
    }

    // Before the check, so that nothing waits between it and the start
    const knownFile =
      skipKnown && scraper.type === ScraperType.PARTS ? await saveKnownParts() : undefined;

    if (isCrawling(name)) {
      return res.status(400).json({ error: `Scraper '${name}' is already crawling` });
    }

    const { session } = startSession(scraper, products, knownFile);
    const { sessionId } = session;

    res.json({ message: `Crawl session for '${name}' started`, sessionId, session });
  } catch (err: any) {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: "Validation failed", details: err.issues });
    }
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /stop - Stop a crawl session
app.post("/stop", (req: Request, res: Response) => {
  try {
    const { name } = CrawlStopSchema.parse(req.body);

    const active = activeSessions.get(name);
    if (!active || active.session.state !== CrawlState.CRAWLING) {
      return res.status(400).json({ error: `No active crawling session found for '${name}'` });
    }

    // Ask the child to exit by itself first (cleans up its temp cache), then force it
    const { child } = active;
    if (child.connected) {
      child.send({ stop: true });
    } else {
      child.kill("SIGINT");
    }
    setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    }, 5000).unref();
    active.session.state = CrawlState.STOPPED;
    active.session.endTime = new Date();

    res.json({
      message: `Crawl session for '${name}' stopped`,
      session: active.session,
    });
  } catch (err: any) {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: "Validation failed", details: err.issues });
    }
    res.status(500).json({ error: err.message });
  }
});

// 4. GET /status - Get status of all sessions
app.get("/status", (req: Request, res: Response) => {
  const list = Array.from(activeSessions.values()).map(({ session }) => session);
  res.json(list);
});

// GET /schedule - When the shops are crawled by themselves
app.get("/schedule", (req: Request, res: Response) => {
  res.json(schedule.status());
});

/**
 * Crawl a single page in-process through the same pipeline as a full crawl (rate limit,
 * retries, timeout, parse), without following the links `extract` returns.
 * @returns The parsed items, and the messages of items that failed.
 * @throws The first error when nothing could be extracted at all.
 */
async function runManualExtraction(
  scraper: APIWebsiteInfo<unknown, unknown>,
  request: RequestOptions["request"],
  product: Products
): Promise<{ items: unknown[]; errors: string[] }> {
  const singlePage: APIWebsiteInfo<unknown, unknown> = {
    ...scraper,
    async extract(response, info) {
      const result = await scraper.extract.call(scraper, response, info);
      return Array.isArray(result) ? result : result.raw;
    },
  };

  const cache = new HybridCrawlCache();
  const stream = new CrawlStream(singlePage, { cache, sessionId: "manual-run" });
  const items: unknown[] = [];
  const errors: Error[] = [];

  stream.on("data", (item) => items.push(item));
  stream.monitorStream.on("data", (chunk) => {
    if (chunk?.error) errors.push(chunk.error);
  });

  const finished = new Promise<void>((resolve, reject) => {
    stream.once("end", resolve);
    stream.once("error", reject);
  });
  stream.end({ request, product });

  try {
    await finished;
  } finally {
    cache.dispose?.();
  }

  if (items.length === 0 && errors.length > 0) throw errors[0];
  return { items, errors: errors.map((error) => error.message) };
}

// 5. POST /test - Test a crawl on the first page in-process (does not save to DB)
app.post("/test", async (req: Request, res: Response) => {
  try {
    const { name, product } = CrawlTestSchema.parse(req.body);
    const scraperConfig = ScraperRegistry.findByName(name);

    if (!scraperConfig) {
      return res.status(404).json({ error: `Scraper '${name}' not found` });
    }

    const scraper = scraperConfig.config;
    if (!scraper.path) {
      return res.status(400).json({ error: `Scraper '${name}' does not support path generation` });
    }

    const requestOptions = scraper.path(product, 1);
    if (!requestOptions) {
      return res.status(400).json({
        error: `Product '${product}' not supported by scraper '${name}'`,
      });
    }

    // The request is passed as the scraper built it, headers and method included
    const { items, errors } = await runManualExtraction(scraper, requestOptions.request, product);
    res.json({ success: true, count: items.length, items, errors });
  } catch (err: any) {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: "Validation failed", details: err.issues });
    }
    console.error("Error testing scraper:", err);
    res.status(500).json({ error: err.message });
  }
});

// 6. POST /extract - Manually extract from a specific URL in-process (saves to DB via backend ingest)
app.post("/extract", async (req: Request, res: Response) => {
  try {
    const { url, product, name } = CrawlExtractSchema.parse(req.body);
    const scraperConfig = ScraperRegistry.findByName(name);

    if (!scraperConfig) {
      return res.status(404).json({ error: `Scraper '${name}' not found` });
    }

    const scraper = scraperConfig.config;

    // Check if the domain matches the URL domain
    const urlHostname = new URL(url).hostname.replace("www.", "");
    const scraperHostname = new URL(scraper.domain).hostname.replace("www.", "");

    if (urlHostname !== scraperHostname) {
      return res.status(400).json({
        error: `URL domain '${urlHostname}' does not match scraper domain '${scraperHostname}'`,
      });
    }

    const { items, errors } = await runManualExtraction(scraper, url, product);

    // Save results to DB via ingestion endpoint if we found items and it's a seller scraper
    if (items.length > 0 && scraperConfig.type === ScraperType.SELLERS) {
      const itemsToIngest = items.map((item) => ({
        result: item,
        info: { product, url },
      }));

      try {
        const response = await fetchWithRetry(`${BACKEND_URL}/crawler/ingest`, {
          method: "POST",
          headers: backendHeaders,
          body: JSON.stringify({ items: itemsToIngest }),
        });
        if (!response.ok) {
          await logFailedResponse("ingest manually extracted items", response);
        }
      } catch (ingestErr) {
        console.error("Ingestion error during manual extract:", ingestErr);
      }
    }

    res.json({ success: true, count: items.length, items, errors });
  } catch (err: any) {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: "Validation failed", details: err.issues });
    }
    console.error("Error during manual extract:", err);
    res.status(500).json({ error: err.message });
  }
});

const sellers = ScraperRegistry.list().filter(({ type }) => type === ScraperType.SELLERS);
const schedule = startSchedule(
  readSchedule(
    process.env,
    sellers.map(({ name }) => name)
  ),
  (shops) =>
    crawlInTurn(shops, async (name) => {
      if (isCrawling(name)) return console.log(`[Schedule] '${name}' is already crawling`);
      const { done, session } = startSession(ScraperRegistry.findByName(name)!);
      await done;
      const { success, failed } = session.progress;
      console.log(`[Schedule] '${name}' ${session.state}: ${success} saved, ${failed} failed`);
    })
);

app.listen(PORT, () => {
  console.log(`[Crawler Server] Isolated Express.js crawler server running on port ${PORT}`);
  pruneOldLogs().then((count) => {
    if (count > 0) console.log(`[Crawler Server] Deleted ${count} old log files`);
  });
});
