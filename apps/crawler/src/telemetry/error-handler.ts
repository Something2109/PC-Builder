import { normalizeDomain } from "@pc-builder/shared";
import { createWriteStream, WriteStream, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { Writable, WritableOptions } from "node:stream";

import { HybridCrawlCache } from "../storage/cache";
import { CrawlCache, ErrorObject, InternalStage, summarizeCrawlInfo } from "../types/interface";
import { safeStringify } from "./safe-json";

/**
 * The stage that failed, from the stage of the info it was processing: a unit fails in the
 * stage after the one it last completed.
 */
const FAILED_STAGE: Record<InternalStage, string> = {
  [InternalStage.Init]: InternalStage.Fetch,
  [InternalStage.Fetch]: InternalStage.Extract,
  [InternalStage.Extract]: InternalStage.Parse,
  [InternalStage.Parse]: "output",
};

/** Read a numeric property a stage attached to the error (status, attempts, timing). */
function numberProp(error: unknown, key: string): number | undefined {
  const value = (error as Record<string, unknown> | undefined)?.[key];
  return typeof value === "number" ? value : undefined;
}

export class ErrorHandler extends Writable {
  private readonly logStream: WriteStream;
  private readonly sessionId?: string;
  /** Must be the cache the crawl stream writes to, or cached payloads cannot be read. */
  private readonly cache: CrawlCache;

  constructor(options: WritableOptions & { path: string; sessionId?: string; cache?: CrawlCache }) {
    const { path: logPath, sessionId, cache, ...writableOptions } = options;
    super({ objectMode: true, ...writableOptions });
    this.sessionId = sessionId;
    this.cache = cache ?? new HybridCrawlCache();
    if (!existsSync(logPath)) {
      mkdirSync(logPath, { recursive: true });
    }
    this.logStream = createWriteStream(
      path.join(logPath, "failed_requests.jsonl"),
      { flags: "a" } // Append mode
    );
  }

  /**
   * Read, then free, the cached response body a failed unit left behind. Only the fetch
   * stage stores a cache key: extract and parse data are the items themselves.
   */
  private async takeCachedPayload(info: ErrorObject["info"] | undefined): Promise<string> {
    const key = info?.data?.[InternalStage.Fetch as keyof typeof info.data];
    if (typeof key !== "string") return "";

    try {
      return await this.cache.get<string>(key);
    } catch {
      return "";
    } finally {
      await this.cache.delete(key);
    }
  }

  async _write(
    chunk: ErrorObject,
    _encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ): Promise<void> {
    if (!chunk?.error) {
      callback();
      return;
    }

    const { info, error } = chunk;

    let urlObj: any = info?.data?.init?.url;
    if (!urlObj && info?.request) {
      if (typeof info.request === "object" && "url" in info.request) {
        urlObj = (info.request as any).url;
      } else {
        urlObj = info.request;
      }
    }
    const url = urlObj ? urlObj.toString() : "";

    const rawPayload = await this.takeCachedPayload(info);

    let domain = "default";
    if (urlObj) {
      try {
        const hostname = urlObj instanceof URL ? urlObj.hostname : new URL(url).hostname;
        domain = normalizeDomain(hostname);
      } catch {
        domain = normalizeDomain(url);
      }
    }

    const failedStage = info?.stage ? FAILED_STAGE[info.stage] : "unknown";
    const fetchFailed = failedStage === InternalStage.Fetch;

    const trace = {
      sessionId: this.sessionId || "manual-run",
      scraperName: domain,
      product: info?.product,
      url,
      status: "FAILED",
      fetchStage: {
        // A failed fetch reports the HTTP status of its error (0 for network errors)
        statusCode: fetchFailed
          ? (numberProp(error, "status") ?? 0)
          : (info?.meta?.statusCode ?? 0),
        responseTimeMs: fetchFailed
          ? (numberProp(error, "responseTimeMs") ?? 0)
          : (info?.meta?.responseTimeMs ?? 0),
        rawPayload: rawPayload || undefined,
      },
      extractStage: {
        success: failedStage === InternalStage.Parse || failedStage === "output",
        itemsCount: info?.meta?.itemsCount ?? 0,
      },
      parseStage: {
        success: failedStage === "output",
      },
      errorDetails: {
        stage: failedStage,
        message: error.message || String(error),
        stack: error.stack,
      },
      createdAt: new Date().toISOString(),
    };

    const serializedError = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      status: numberProp(error, "status"),
      attempts: numberProp(error, "attempts"),
    };

    // The log keeps the full info (raw item included) for debugging; it may be circular
    const logLine = safeStringify({ info, error: serializedError, failedStage });

    this.logStream.write(logLine + "\n", (err) => {
      if (process.connected) {
        process.send?.({ trace });
        process.send?.({ error: serializedError, info: info && summarizeCrawlInfo(info) });
      }
      callback(err);
    });
  }

  _final(callback: (error?: Error | null) => void): void {
    this.logStream.end(callback);
  }
}
