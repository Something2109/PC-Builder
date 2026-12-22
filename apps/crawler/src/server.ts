import {
  CrawlerSession,
  CrawlIngestItem,
  ScraperType,
  CrawlState,
  CrawlStartSchema,
  CrawlStopSchema,
  CrawlTestSchema,
  CrawlExtractSchema,
  Products,
} from "@pc-builder/shared";
import cors from "cors";
import express, { Request, Response } from "express";
import { fork, ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ZodError } from "zod";

import { ScraperRegistry } from "./core/registry";
import { CrawlStream } from "./core/stream";
import { HybridCrawlCache } from "./storage/cache";
import { appendJsonLines, pruneOldLogs, runFileId } from "./telemetry/log-files";
import { APIWebsiteInfo, RequestOptions } from "./types/interface";

const app = express();
const PORT = process.env.PORT || 5001;
/** The backend API base URL, global "/api" prefix included. */
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:3000/api").replace(/\/+$/, "");
/** Token shared with the backend, required by its internal ingest endpoints. */
const CRAWLER_INGEST_TOKEN = process.env.CRAWLER_INGEST_TOKEN;

if (!CRAWLER_INGEST_TOKEN) {
  console.warn(
    "[Crawler Server] CRAWLER_INGEST_TOKEN is not set: the backend will refuse crawled items and traces."
  );
}

/** Headers of a JSON request to the backend's internal crawler endpoints. */
const backendHeaders: Record<string, string> = {
  "Content-Type": "application/json",
  ...(CRAWLER_INGEST_TOKEN ? { "x-crawler-token": CRAWLER_INGEST_TOKEN } : {}),
};

app.use(cors());
app.use(express.json());

const activeSessions = new Map<string, { child: ChildProcess; session: CrawlerSession }>();

/**
 * Whether a failed response may succeed when sent again: server errors, timeouts and rate
 * limits. Other 4xx (bad token, validation, missing route) fail the same way every time.
 */
function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408 || status === 429;
}

/**
 * Fetch with retries and exponential backoff, on network errors and retryable statuses only.
 * @returns The last response, which may not be ok.
 * @throws The network error of the last attempt.
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 3,
  delayMs = 1000
): Promise<globalThis.Response> {
  for (let attempt = 0; ; attempt++) {
    const retriesLeft = retries - attempt;
    let reason: string;
    let error: unknown;

    try {
      const response = await fetch(url, options);
      if (response.ok || !isRetryableStatus(response.status) || retriesLeft <= 0) {
        return response;
      }
      reason = `status ${response.status}`;
    } catch (err) {
      if (retriesLeft <= 0) throw err;
      reason = "error";
      error = err;
    }

    const wait = delayMs * 2 ** attempt;
    console.warn(
      `[Crawler Server] Request to ${url} failed with ${reason}. Retrying in ${wait}ms... (${retriesLeft} retries left)`,
      ...(error ? [error] : [])
    );
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

/** Log a backend response that was not ok, with its status and body. */
async function logFailedResponse(what: string, response: globalThis.Response) {
  const body = await response.text().catch(() => "");
  console.error(
    `[Crawler Server] Failed to ${what}: ${response.status} ${response.statusText}${body ? ` - ${body.slice(0, 500)}` : ""}`
  );
}

/** Errors kept per session for the dashboard; older ones are dropped. */
const MAX_SESSION_ERRORS = 100;

/** Longest time a batch waits for more records before it is sent. */
const BATCH_DELAY_MS = 1500;

/**
 * Collect records and post them to a backend endpoint in batches, sent once a batch is full
 * or has waited {@link BATCH_DELAY_MS}. A batch the backend does not take, after retries,
 * is appended to a file under the log folder instead of being lost.
 */
function createBackendBatcher<T>(options: {
  /** Backend path, after the API base URL. */
  endpoint: string;
  /** Property of the request body holding the batch. */
  key: string;
  maxSize: number;
  /** Where undelivered batches go, relative to the log folder. */
  undeliveredFile: string;
}) {
  let buffer: T[] = [];
  let timer: NodeJS.Timeout | null = null;

  const keepUndelivered = async (batch: T[], reason: string) => {
    try {
      const file = await appendJsonLines(options.undeliveredFile, batch);
      console.error(
        `[Crawler Server] ${batch.length} ${options.key} not delivered (${reason}), kept in ${file}`
      );
    } catch (err) {
      console.error(
        `[Crawler Server] ${batch.length} ${options.key} not delivered (${reason}) and could not be kept:`,
        err
      );
    }
  };

  const flush = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (buffer.length === 0) return;
    const batch = buffer;
    buffer = [];

    try {
      const response = await fetchWithRetry(`${BACKEND_URL}${options.endpoint}`, {
        method: "POST",
        headers: backendHeaders,
        body: JSON.stringify({ [options.key]: batch }),
      });
      if (!response.ok) {
        await logFailedResponse(`ingest batch of ${batch.length} ${options.key}`, response);
        await keepUndelivered(batch, `status ${response.status}`);
      }
    } catch (err) {
      console.error(`[Crawler Server] Error sending ${options.key} to backend:`, err);
      await keepUndelivered(batch, "network error");
    }
  };

  const add = (record: T) => {
    buffer.push(record);
    if (buffer.length >= options.maxSize) {
      void flush();
    } else if (!timer) {
      timer = setTimeout(() => void flush(), BATCH_DELAY_MS);
    }
  };

  return { add, flush };
}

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
app.post("/start", (req: Request, res: Response) => {
  try {
    const { name, products } = CrawlStartSchema.parse(req.body);

    const scraper = ScraperRegistry.findByName(name);

    if (!scraper) {
      return res.status(404).json({ error: `Scraper '${name}' not found` });
    }

    if (activeSessions.has(name)) {
      const existing = activeSessions.get(name);
      if (existing?.session.state === CrawlState.CRAWLING) {
        return res.status(400).json({ error: `Scraper '${name}' is already crawling` });
      }
    }

    // Determine products to crawl
    const productsToCrawl =
      products && Array.isArray(products) ? products : scraper.supportedProducts || [];

    const sessionId = randomUUID();
    void pruneOldLogs();

    // Spawn child process
    const indexScript = fs.existsSync(path.join(__dirname, "index.ts"))
      ? path.join(__dirname, "index.ts")
      : path.join(__dirname, "index.js");

    const args = [
      "--path",
      scraper.path,
      "--product",
      ...productsToCrawl,
      "--session-id",
      sessionId,
    ];

    const child = fork(indexScript, args, {
      execArgv: indexScript.endsWith(".ts")
        ? ["-r", "ts-node/register", "-r", "tsconfig-paths/register"]
        : [],
    });

    const session: CrawlerSession = {
      sessionId,
      name,
      domain: scraper.domain,
      type: scraper.type,
      products: productsToCrawl,
      state: CrawlState.CRAWLING,
      progress: {
        init: 0,
        fetch: 0,
        extract: 0,
        parse: 0,
        success: 0,
        failed: 0,
      },
      errors: [],
      startTime: new Date(),
    };

    activeSessions.set(name, { child, session });

    // Results and traces are sent to the backend in batches
    const fileId = runFileId(sessionId);
    const items = createBackendBatcher<CrawlIngestItem>({
      endpoint: "/crawler/ingest",
      key: "items",
      maxSize: 100,
      undeliveredFile: `undelivered/${fileId}-items.jsonl`,
    });
    const traces = createBackendBatcher<unknown>({
      endpoint: "/crawler/trace",
      key: "traces",
      maxSize: 50,
      undeliveredFile: `undelivered/${fileId}-traces.jsonl`,
    });

    child.on("message", (message: any) => {
      if (message.progress) {
        session.progress = message.progress;
      } else if (message.result) {
        items.add({
          result: message.result,
          info: {
            product: message.info.product,
            url: message.info.data.init?.url || message.info.request?.url || message.info.request,
          },
        });
      } else if (message.trace) {
        traces.add(message.trace);
      } else if (message.error) {
        // Keep the latest errors only; progress.failed holds the total
        session.errors.push(message.error);
        if (session.errors.length > MAX_SESSION_ERRORS) {
          session.errors.splice(0, session.errors.length - MAX_SESSION_ERRORS);
        }
      }
    });

    child.on("exit", (code, signal) => {
      void items.flush();
      void traces.flush();
      // A session stopped through /stop keeps its STOPPED state whatever the exit code is
      if (session.state === CrawlState.CRAWLING) {
        session.state = code === 0 ? CrawlState.COMPLETED : CrawlState.FAILED;
        session.endTime = new Date();
      }
      console.log(
        `[Crawler Server] Scraper '${name}' exited with code ${code}${signal ? ` (${signal})` : ""}`
      );
    });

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

app.listen(PORT, () => {
  console.log(`[Crawler Server] Isolated Express.js crawler server running on port ${PORT}`);
  pruneOldLogs().then((count) => {
    if (count > 0) console.log(`[Crawler Server] Deleted ${count} old log files`);
  });
});
