import { Products } from "@pc-builder/shared";
import { Readable, Writable } from "node:stream";
import { finished } from "node:stream/promises";

import { HybridCrawlCache } from "../storage/cache";
import { KnownProducts } from "../storage/known";
import { StreamStorageWriter } from "../storage/storage";
import { ErrorHandler } from "../telemetry/error-handler";
import { LOG_DIR, runFileId } from "../telemetry/log-files";
import { StreamMonitor } from "../telemetry/monitor";
import { APIWebsiteInfo, CrawlCache, CrawlStorageAdapter } from "../types/interface";
import { CrawlStream } from "./stream";

/**
 * The main crawler class.
 * The crawl process comprises many streams, each for a main crawl funtions, piped together
 * to decrease the block time of each crawl info's process affect the next one's process.
 * Should be used when dealing with large data of crawl info.
 */
class Crawler<Raw, Final = Raw, Fetched = Response> {
  private readonly info?: APIWebsiteInfo<Raw, Final, Fetched>;
  private readonly input: Readable;
  private readonly output: Writable;
  private readonly errorHandler: ErrorHandler;
  private readonly monitor?: Writable;
  private readonly sessionId?: string;
  /** One cache per crawl, shared by the pipeline and the error handler. */
  private readonly cache: CrawlCache;
  private readonly known?: KnownProducts;

  /**
   * The crawler constructor.
   * @param info Optional website api to be used by the crawler. If omitted, scraper is resolved dynamically.
   * @param options The options for the crawler. Take output as a {@link Writable} or adapter as {@link CrawlStorageAdapter}.
   */
  constructor(
    info?: APIWebsiteInfo<Raw, Final, Fetched>,
    options?: {
      output?: Writable;
      adapter?: CrawlStorageAdapter<any>;
      errorHandler?: ErrorHandler;
      logPath?: string;
      monitor?: Writable;
      sessionId?: string;
      cache?: CrawlCache;
      /** The products crawled before, whose pages are left out. */
      known?: KnownProducts;
    }
  ) {
    this.info = info;
    this.sessionId = options?.sessionId;
    this.known = options?.known;
    this.cache = options?.cache ?? new HybridCrawlCache();

    this.input = new Readable({
      objectMode: true,
      read() {},
      highWaterMark: 64,
    });
    this.output =
      options?.output ??
      (options?.adapter ? new StreamStorageWriter(options.adapter) : this.createDefaultOutput());
    // Each run writes its own log files, named after its session
    const logPath = options?.logPath ?? LOG_DIR;
    const fileId = runFileId(this.sessionId);
    this.errorHandler =
      options?.errorHandler ??
      new ErrorHandler({ path: logPath, fileId, sessionId: this.sessionId, cache: this.cache });
    this.monitor = options?.monitor ?? new StreamMonitor({ logPath, fileId });
  }
  /**
   * The crawl function.
   * Initializes the {@link CrawlStream} pipeline, connects it to input/output,
   * sets up monitoring, and starts the crawl process.
   * @param products Optional list of products to start crawling with.
   * @returns A promise resolved once every request (including the links found while crawling)
   * has settled and the output, monitor and error handler have flushed.
   * @throws When a website refused the requests, which stopped its crawl.
   */
  async crawl(products?: Products[]): Promise<void> {
    const crawlStream = new CrawlStream(this.info, {
      sessionId: this.sessionId,
      cache: this.cache,
      known: this.known,
    });

    // 1. Input Piping: ending the input lets the crawl stream finish once it runs out of work
    this.input.pipe(crawlStream);

    // 2. Output Piping
    // CrawlStream readable side now only emits successful results (Final).
    crawlStream.pipe(this.output);

    // 3. Monitoring & Error Handling
    const sinks: Writable[] = [this.output, this.errorHandler];
    if (this.monitor) {
      crawlStream.monitorStream.pipe(this.monitor);
      sinks.push(this.monitor);
    }
    crawlStream.monitorStream.pipe(this.errorHandler);

    // 4. Error propagation: a fatal stream error aborts the crawl
    const failed = new Promise<never>((_, reject) => crawlStream.once("error", reject));

    // Start with seeds, then close the input
    this.start(products);
    this.input.push(null);

    await Promise.race([Promise.all(sinks.map((sink) => finished(sink))), failed]);

    if (this.known) {
      // Not in the standard output, which can have the results
      console.error(`Skipped ${crawlStream.skipped} products crawled before`);
    }

    // What was found before is kept, but the crawl is not complete.
    crawlStream.refusals.checkAll();
  }

  /**
   * Generates initial crawl infos and pushes them to the input stream.
   * @param products List of products to crawl.
   */
  private start(products?: Products[]) {
    if (!this.info?.path) return;

    const getPath = this.info?.path;

    products ??= this.info.supportedProducts ?? Object.values(Products);

    products.forEach((product) => {
      // Default to page 1 for now
      const requestOptions = getPath(product, 1);

      if (requestOptions) {
        this.input.push(requestOptions);
      }
    });
  }

  /**
   * Create a writable stream that write the {@link ParseResult}
   * to the {@link process.stdout} stream.
   * @returns The created output stream.
   */
  private createDefaultOutput() {
    return new Writable({
      objectMode: true,
      write(chunk: any, _, callback) {
        if (chunk && typeof chunk === "object" && "error" in chunk) {
          callback();
          return;
        }
        const str = JSON.stringify(chunk);
        process.stdout.write(str + "\n", callback);
      },
    });
  }
}

export { Crawler };
