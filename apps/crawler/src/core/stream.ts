import { normalizeDomain } from "@pc-builder/shared";
import {
  Duplex,
  DuplexOptions,
  PassThrough,
  pipeline,
  Transform,
  TransformCallback,
} from "node:stream";

import { HybridCrawlCache } from "../storage/cache";
import { KnownProducts } from "../storage/known";
import {
  APIWebsiteInfo,
  CrawlCache,
  CrawlData,
  CrawlInfo,
  CrawlMeta,
  FetchFunction,
  InternalStage,
  RequestObject,
  RequestOptions,
  isCrawlInfoObject,
  summarizeCrawlInfo,
} from "../types/interface";
import { DEFAULT_TIMEOUT_MS, defaultStealthFetch } from "./fetcher";
import { PipelineTransform } from "./pipeline-transform";
import { HostRateLimiter } from "./rate-limiter";
import { RefusalGuard } from "./refusal-guard";
import { ScraperRegistry } from "./registry";
import { withRetry } from "./retry";

/** Extra fetch attempts after the first, unless the scraper sets `retries`. */
const DEFAULT_RETRIES = 3;

/** Whether this is the page a crawl of the product starts with. */
function isFirstPage(
  api: Pick<APIWebsiteInfo<unknown>, "path">,
  product: CrawlInfo<InternalStage>["product"],
  { url, body }: RequestObject
): boolean {
  const request = api.path?.(product, 1)?.request;
  if (!request) return false;
  const first: { url: string | URL; body?: unknown } =
    typeof request === "string" || request instanceof URL ? { url: request } : request;
  // The page of some websites is in the body.
  return new URL(first.url).href === new URL(url).href && first.body === body;
}

/**
 * The crawl stream extending the Node's {@link Duplex} class.
 * The stream acts as a wrapper for the Fetch -> Extract -> Parse pipeline.
 * It is a Duplex stream where the writable side feeds the pipeline (init stage)
 * and the readable side outputs the final results.
 * It uses {@link PipelineTransform} for async stages to manage concurrency and state,
 * and standard {@link Transform} for synchronous post-processing.
 */
class CrawlStream<Raw, Final = Raw, Fetched = Response> extends Duplex {
  private readonly info?: APIWebsiteInfo<Raw, Final, Fetched>;
  private readonly cache: CrawlCache;
  private readonly rateLimiter = new HostRateLimiter();
  /** Stops the requests to a website which refuses them. */
  public readonly refusals = new RefusalGuard();
  public readonly monitorStream: PassThrough;
  private readonly sessionId?: string;

  /**
   * Number of crawl units still in flight: requests written to the stream (or queued as
   * `next` links) plus extracted items, which have not yet produced a result or an error.
   * The pipeline is ended once the writable side has ended and this count reaches zero,
   * because until then extract may still feed new links back into the input stage.
   */
  private pending = 0;
  /** Keys (see {@link requestKey}) of every request accepted so far in this crawl. */
  private readonly seenRequests = new Set<string>();
  private readonly known?: KnownProducts;
  /** The number of pages left out, as their products were crawled before. */
  public skipped = 0;
  private inputEnded = false;
  private pipelineEnding = false;
  private finalCallback?: (error?: Error | null) => void;

  // Pipeline stages
  private readonly inputTransform: Transform;
  private readonly fetchStream: PipelineTransform<
    CrawlInfo<InternalStage.Init>,
    CrawlInfo<InternalStage.Fetch>
  >;
  private readonly extractStream: PipelineTransform<
    CrawlInfo<InternalStage.Fetch>,
    CrawlInfo<InternalStage.Extract>[]
  >;
  private readonly parseStream?: PipelineTransform<
    CrawlInfo<InternalStage.Extract>,
    CrawlInfo<InternalStage.Parse>
  >;
  private readonly outputTransform: Transform;
  private readonly streamOptions: {
    concurrency: number;
    highWaterMark: number;
  };

  /**
   * Constructs a new CrawlStream.
   * @param info The website info implementation (fetch, extract, parse logic).
   * @param options Stream options including concurrency and custom log path.
   */
  constructor(
    info?: APIWebsiteInfo<Raw, Final, Fetched>,
    options?: Omit<DuplexOptions, "objectMode"> & {
      concurrency?: number;
      logPath?: string;
      sessionId?: string;
      /** Cache shared with consumers of {@link monitorStream} (e.g. the error handler). */
      cache?: CrawlCache;
      /** The products whose pages are not requested again. */
      known?: KnownProducts;
    }
  ) {
    super({ objectMode: true, ...options });

    this.known = options?.known;
    this.info = info;
    this.sessionId = options?.sessionId;
    this.cache = options?.cache ?? new HybridCrawlCache();

    this.streamOptions = {
      concurrency: options?.concurrency ?? 10,
      highWaterMark: options?.highWaterMark ?? 64,
    };
    this.monitorStream = new PassThrough({ objectMode: true });
    this.inputTransform = this.initStage(this.createInputTransform);

    // Initialize pipeline stages
    this.fetchStream = this.initStage(this.createFetchStream);
    this.extractStream = this.initStage(this.createExtractStream);
    this.outputTransform = this.createResultFilter();

    const streams: PipelineTransform<any, any>[] = [this.fetchStream, this.extractStream];

    if (!this.info || this.info.parse) {
      this.parseStream = this.initStage(this.createParseStream);
      streams.push(this.parseStream);
    }

    // Use pipeline for error propagation and cleanup
    const pipelineStreams: (Transform | Duplex)[] = [
      this.inputTransform,
      ...streams,
      this.outputTransform,
    ];

    pipeline(pipelineStreams, (err) => {
      if (err) this.emit("error", err);
    });

    // Listen to outputs from the final filter and push them to the Duplex's readable side
    this.outputTransform.on("data", (chunk: any) => {
      if (!this.push(chunk)) {
        this.outputTransform.pause();
      }
    });

    // Every stage has ended once the last one has: close the monitor and readable side
    this.outputTransform.on("end", () => {
      this.monitorStream.end();
      this.push(null);
    });

    // Handle errors logic (Monitor stream)
    this.monitorStream.on("error", (err) => this.emit("error", err));
  }

  /**
   * Writes data to the stream (input for the pipeline).
   * Passed chunks are written to the internal `inputTransform`.
   * @param chunk The data chunk to write (usually CrawlInfo).
   * @param encoding The encoding (ignored for object mode).
   * @param callback Callback when write is complete.
   */
  _write(chunk: any, encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    this.track(1);
    if (this.inputTransform.write(chunk, encoding)) {
      callback();
    } else {
      this.inputTransform.once("drain", callback);
    }
  }

  /**
   * Finalizes the stream.
   * The internal pipeline is only ended once every in-flight unit has settled
   * (see {@link pending}); ending it earlier would reject the `next` links extract emits.
   * @param callback Callback when finalization is complete.
   */
  _final(callback: (error?: Error | null) => void): void {
    this.inputEnded = true;
    this.finalCallback = callback;
    this.endPipelineIfDone();
  }

  /**
   * Adjusts the in-flight counter and ends the pipeline when nothing is left to do.
   * Increase before the work is handed on, decrease once a unit has settled.
   * @param delta The change in the number of in-flight units.
   */
  private track(delta: number) {
    this.pending += delta;
    this.endPipelineIfDone();
  }

  private endPipelineIfDone() {
    if (!this.inputEnded || this.pending > 0 || this.pipelineEnding) return;

    this.pipelineEnding = true;
    this.inputTransform.end(() => this.finalCallback?.());
  }

  /**
   * Reads data from the stream (output from the pipeline).
   * Resumes the `resultFilter` if it was paused.
   * @param size Number of bytes to read (ignored for object mode).
   */
  _read(_size: number): void {
    // Resume pipeline if it was paused
    if (this.outputTransform.isPaused()) {
      this.outputTransform.resume();
    }
  }

  /**
   * Creates the Input transform stream.
   * Transforms raw `RequestOptions` (or existing `CrawlInfo`) into `CrawlInfo<Init>`.
   */
  private readonly createInputTransform = () => {
    const self = this;
    return new Transform({
      objectMode: true,
      transform(chunk: RequestOptions | CrawlInfo, encoding, callback) {
        if (isCrawlInfoObject(chunk)) {
          this.push(chunk);
          callback();
          return;
        }

        const { request, product } = chunk;

        try {
          // Normalize RequestOptions to RequestObject
          let requestObject: RequestObject;
          if (typeof request === "string" || request instanceof URL) {
            requestObject = { url: new URL(request.toString()) };
          } else if ("url" in request && !(request.url instanceof URL)) {
            requestObject = { ...request, url: new URL(request.url) };
          } else {
            requestObject = request;
          }

          // Drop requests already seen in this crawl, e.g. pagination looping back
          const key = requestKey(requestObject);
          if (self.seenRequests.has(key)) {
            self.track(-1);
            callback();
            return;
          }
          self.seenRequests.add(key);

          const info: CrawlInfo<InternalStage.Init> = {
            request,
            product,
            stage: InternalStage.Init,
            data: { [InternalStage.Init]: requestObject },
            index: 0,
          };

          this.push(info);
        } catch (error) {
          // An invalid request must not tear down the whole pipeline: report and settle it
          self.monitorStream.write({
            info: { request, product, stage: InternalStage.Init, data: {}, index: 0 },
            error: error instanceof Error ? error : new Error(String(error)),
          });
          self.track(-1);
        }
        callback();
      },
    });
  };

  /** Settles a unit whose processing failed in a {@link PipelineTransform} stage. */
  private readonly onStageError = () => this.track(-1);

  /**
   * Creates the Fetch stream.
   * This stream processes {@link CrawlInfo} inputs and returns fetched data or errors.
   * Uses {@link ParallelTransform} for concurrency.
   * @returns The configured fetch stream.
   */
  private readonly createFetchStream = () => {
    return new PipelineTransform(
      async (info: CrawlInfo<InternalStage.Init>) => {
        // Resolve scraper configuration dynamically
        const url = info.data[InternalStage.Init].url;
        const api = this.info || (await ScraperRegistry.getScraper(url.hostname));

        const delayMs = api.delayMs !== undefined ? api.delayMs : 1000;
        const timeoutMs = api.timeoutMs ?? DEFAULT_TIMEOUT_MS;
        const fetcher: FetchFunction<Fetched> =
          (api.fetch as FetchFunction<Fetched> | undefined) ||
          ((request: RequestObject) =>
            defaultStealthFetch(request, timeoutMs) as unknown as Promise<Fetched>);

        const meta: CrawlMeta = { attempts: 0 };
        let attemptStartedAt = 0;

        // Fetching and reading the body are retried together: either can fail transiently
        let payload: string;
        try {
          payload = await withRetry(
            async () => {
              // Respect scraper rate limit and delay per domain name, retries included
              if (delayMs > 0) {
                await this.rateLimiter.wait(url, delayMs);
              }
              this.refusals.check(url.hostname);

              meta.attempts = (meta.attempts ?? 0) + 1;
              attemptStartedAt = Date.now();
              const response = await this.refusals.watch(url.hostname, () =>
                fetcher(info.data[InternalStage.Init])
              );
              const status = (response as { status?: unknown } | undefined)?.status;
              meta.statusCode = typeof status === "number" ? status : undefined;

              let body: string;
              if (response && typeof (response as any).text === "function") {
                body = (await (response as any).text()) as string;
              } else if (response && typeof (response as any).json === "function") {
                body = JSON.stringify(await (response as any).json());
              } else {
                body = response ? String(response) : "";
              }
              meta.responseTimeMs = Date.now() - attemptStartedAt;
              return body;
            },
            { retries: api.retries ?? DEFAULT_RETRIES, baseDelayMs: Math.max(delayMs, 1000) }
          );
        } catch (error) {
          // Keep the measurements of the last attempt for the error trace
          if (error && typeof error === "object") {
            Object.assign(error, {
              attempts: meta.attempts,
              responseTimeMs: attemptStartedAt ? Date.now() - attemptStartedAt : 0,
            });
          }
          throw error;
        }

        // Cache heavy response body on disk
        const cacheKey = `response:${info.product}:${info.index}:${Date.now()}:${Math.random()}`;
        await this.cache.set(cacheKey, payload);

        return { ...this.createNextCrawlInfo(info, InternalStage.Fetch, cacheKey), meta };
      },
      {
        concurrency: this.streamOptions?.concurrency ?? 10,
        highWaterMark: this.streamOptions?.highWaterMark ?? 64,
        onError: this.onStageError,
      }
    );
  };

  /**
   * Creates the Extract stream.
   * This stream runs the API's extract function.
   * It uses {@link PipelineTransform} to handle concurrency and stage transition to 'Extract'.
   * @returns The configured extract stream.
   */
  private readonly createExtractStream = () => {
    return new PipelineTransform(
      async (info: CrawlInfo<InternalStage.Fetch>) => {
        // Resolve scraper configuration dynamically
        const url = info.data[InternalStage.Init].url;
        const api = this.info || (await ScraperRegistry.getScraper(url.hostname));

        // Retrieve from cache
        const fetchCacheKey = info.data.fetch;
        const htmlText = await this.cache.get<string>(fetchCacheKey);

        const mockResponse = {
          text: async () => htmlText,
          json: async () => JSON.parse(htmlText),
          ok: true,
          status: 200,
        } as any;

        // Corrected arguments order: response first, info second
        const result = await api.extract(mockResponse, info);

        const { raw, next } = Array.isArray(result) ? { raw: result, next: [] } : result;
        // Scrapers may return null from `path()` when there is no next page
        const nextRequests = (next ?? []).filter((item): item is RequestOptions => Boolean(item));

        // A website which changed often has an empty list, and no error.
        if (
          !raw.length &&
          !nextRequests.length &&
          isFirstPage(api, info.product, info.data[InternalStage.Init])
        ) {
          throw new Error(`Nothing found on the first page ${url}: the website may have changed`);
        }

        // The lists are still read to their end, as a new product can be anywhere in them
        const wanted = nextRequests.filter(
          ({ productUrl }) => !productUrl || !this.known?.has(productUrl)
        );
        this.skipped += nextRequests.length - wanted.length;

        // Items stay in memory: they are small next to the page they came from
        const meta: CrawlMeta = { ...info.meta, itemsCount: raw.length };
        const extracted = raw.map((item) => ({
          ...this.createNextCrawlInfo(info, InternalStage.Extract, item),
          meta,
        }));
        await this.cache.delete(fetchCacheKey);

        // This unit becomes one unit per extracted item plus one per next link. Nothing may
        // throw after this point, or the unit would be settled twice.
        this.track(extracted.length + wanted.length - 1);
        wanted.forEach((item) => this.inputTransform.write(item));

        return extracted;
      },
      { onError: this.onStageError }
    );
  };

  /**
   * Creates the Parse stream (Optional).
   * This stream runs the API's parse function if provided.
   * @returns The configured parse stream, or undefined if api.parse is irrelevant.
   */
  private readonly createParseStream = () => {
    return new PipelineTransform(
      async (info: CrawlInfo<InternalStage.Extract>) => {
        // Resolve scraper configuration dynamically
        const url = info.data[InternalStage.Init].url;
        const api = this.info || (await ScraperRegistry.getScraper(url.hostname));

        const rawData = info.data[InternalStage.Extract] as Raw;

        let result: Final = rawData as unknown as Final;
        if (api.parse) {
          result = (await api.parse(rawData, info)) as Final;
        }

        return this.createNextCrawlInfo(info, InternalStage.Parse, result);
      },
      { onError: this.onStageError }
    );
  };

  /**
   * Creates the Result filter stream.
   * This is a simple {@link Transform} stream that unwraps the `CrawlInfo` object
   * to emit the final data payload (from Parse or Extract stage).
   * It is synchronous and does not use `PipelineTransform`.
   * @returns The configured result filter transform.
   */
  private readonly createResultFilter = () => {
    const self = this;
    return new Transform({
      objectMode: true,
      async transform(chunk: any, _encoding: BufferEncoding, callback: TransformCallback) {
        const isFinal =
          chunk &&
          typeof chunk === "object" &&
          !chunk.error &&
          (chunk.stage === InternalStage.Parse || chunk.stage === InternalStage.Extract);

        try {
          if (chunk && typeof chunk === "object" && !chunk.error) {
            if (isFinal) {
              const parsedData = chunk.data[chunk.stage];
              // Nothing to emit (and push(null) would end the stream early)
              if (parsedData === null || parsedData === undefined) {
                // `finally` below still settles the unit
                callback();
                return;
              }

              let domain = "default";
              try {
                const urlStr = chunk.data.init.url.toString();
                domain = normalizeDomain(new URL(urlStr).hostname);
              } catch {
                try {
                  domain = normalizeDomain(chunk.data.init.url.toString());
                } catch {}
              }

              const trace = {
                sessionId: self.sessionId || "manual-run",
                scraperName: domain,
                product: chunk.product,
                url: chunk.data.init.url.toString(),
                status: "SUCCESS",
                fetchStage: {
                  // 0 when a custom fetch returns an object without a status
                  statusCode: chunk.meta?.statusCode ?? 0,
                  responseTimeMs: chunk.meta?.responseTimeMs ?? 0,
                },
                extractStage: {
                  success: true,
                  itemsCount: chunk.meta?.itemsCount ?? 1,
                },
                parseStage: {
                  success: true,
                  parsedResult: parsedData,
                },
                createdAt: new Date().toISOString(),
              };

              if (process.connected) {
                process.send?.({ trace });
                // Send only what the parent needs, not the raw item kept in chunk.data
                this.push({ result: parsedData, info: summarizeCrawlInfo(chunk) });
              } else {
                this.push(parsedData);
              }
            } else {
              this.push(chunk);
            }
          }
        } catch (err: unknown) {
          // Report a failed item instead of destroying the whole pipeline
          self.monitorStream.write({
            info: chunk,
            error: err instanceof Error ? err : new Error(String(err)),
          });
        } finally {
          if (isFinal) self.track(-1);
        }
        callback();
      },
    });
  };

  /**
   * Helper to initialize a stage stream and pipe it to the monitor.
   * @param createFn Function that creates the stream.
   * @returns The created and monitored stream.
   */
  private initStage<T extends NodeJS.ReadableStream>(createFn: () => T): T {
    const stream = createFn();
    stream.pipe(this.monitorStream, { end: false });
    return stream;
  }

  /**
   * Creates the next `CrawlInfo` based on the current stage and result.
   * Dynamically assigns the result to the corresponding stage key in `CrawlData`.
   * @param prev The previous `CrawlInfo`.
   * @param result The result from the process function.
   * @returns The new `CrawlInfo`.
   */
  private createNextCrawlInfo<Prev extends InternalStage, Stage extends InternalStage>(
    prev: CrawlInfo<Prev>,
    stage: Stage,
    result: CrawlData<Stage>
  ): CrawlInfo<Stage> {
    const newData: any = { ...prev.data, [stage]: result };

    return { ...prev, stage, data: newData };
  }
}

/**
 * Identity of a request for de-duplication: method, URL without fragment and with sorted
 * query parameters, and the body when it is a string.
 */
function requestKey(request: RequestObject): string {
  const url = new URL(request.url.toString());
  url.hash = "";
  url.searchParams.sort();
  const method = (request.method ?? "GET").toUpperCase();
  const body = typeof request.body === "string" ? request.body : "";
  return `${method} ${url.href} ${body}`;
}

export { CrawlStream };
