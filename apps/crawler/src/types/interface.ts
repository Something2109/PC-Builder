import { Products } from "./Enum";

/** Describe types for the crawl info object */

type RequestObject = {
  url: URL;
} & RequestInit;

type BaseRequestOptions = string | URL | RequestObject;

type RequestOptions = {
  request: BaseRequestOptions;
  product: Products;
  /**
   * Set on the page of a single product: its address, the same as the `url` of the result.
   * The page is not requested when the product was crawled before.
   */
  productUrl?: string | URL;
};

enum InternalStage {
  Init = "init",
  Fetch = "fetch",
  Extract = "extract",
  Parse = "parse",
}

type CrawlStageResult = {
  [InternalStage.Init]: RequestObject;
  /** Cache key of the response body: payloads can be large, so they go to the crawl cache. */
  [InternalStage.Fetch]: string;
  /** The raw item returned by `extract`, held in memory. */
  [InternalStage.Extract]: unknown;
  /** The result returned by `parse`, held in memory. */
  [InternalStage.Parse]: unknown;
};

/**
 * Mapped type defining the data structure available at each stage.
 * Keys are the stages, values are the cumulative data (product + previous stages' results).
 */
type CrawlStageDataMap = {
  [InternalStage.Init]: InternalStage.Init;
  [InternalStage.Fetch]: InternalStage.Init | InternalStage.Fetch;
  [InternalStage.Extract]: InternalStage.Init | InternalStage.Fetch | InternalStage.Extract;
  [InternalStage.Parse]:
    InternalStage.Init | InternalStage.Fetch | InternalStage.Extract | InternalStage.Parse;
};

/**
 * The data attached to the CrawlInfo, strictly typed based on the current stage `S`.
 * It selects the appropriate shape from `CrawlDataMap`.
 */
export type CrawlData<S extends InternalStage> = CrawlStageResult[S];

interface CrawlInfo<S extends InternalStage = InternalStage> {
  stage: S;
  data: Pick<CrawlStageResult, CrawlStageDataMap[S]>;
  request: BaseRequestOptions;
  index: number;
  product: Products;
  /** Measurements collected along the pipeline, for telemetry. */
  meta?: CrawlMeta;
}

/** Telemetry collected while a unit moves through the pipeline. */
type CrawlMeta = {
  /** HTTP status of the successful fetch, when the fetched object exposes one. */
  statusCode?: number;
  /** Duration of the successful fetch attempt, body included. */
  responseTimeMs?: number;
  /** Number of fetch attempts made, retries included. */
  attempts?: number;
  /** Number of raw items extracted from the page this unit came from. */
  itemsCount?: number;
};

/** Describe the type for the output object. */

/**
 * Options to configure the stream behavior.
 */
export type StreamOptions = {
  /** Check `concurrency` in {@link PipelineTransform} */
  concurrency?: number;
  /** Check `highWaterMark` in {@link PipelineTransform} */
  highWaterMark?: number;
};

type ErrorObject = {
  info: CrawlInfo;
  error: Error;
};

/** Describe required types for the crawl API inferface */

export type FetchFunction<Fetched> = (request: RequestObject) => Promise<Fetched>;

export type ExtractFunction<Raw, Fetched> = (
  source: Fetched,
  info: CrawlInfo<InternalStage.Fetch>
) => Promise<Raw[] | { raw: Raw[]; next: RequestOptions[] }>;

export type ParseFunction<Raw, Result> = (
  raw: Raw,
  info: CrawlInfo<InternalStage.Extract>
) => Promise<Result>;

/**
 * The API that all the website crawling object must implement to be
 * used in the crawler.
 */
interface APIWebsiteInfo<Raw, Final = Raw, Fetched = Response> {
  /**
   * The website domain.
   */
  domain: string;

  /**
   * The minimum sequential delay in milliseconds between requests.
   */
  delayMs?: number;

  /**
   * Extra attempts for a fetch that fails with a retryable error (network failure,
   * timeout, 408/425/429/5xx, or any thrown error with such a numeric `status`).
   * Defaults to 3; set 0 to disable retries.
   */
  retries?: number;

  /**
   * Timeout in milliseconds for one attempt of the default fetch, body included.
   * Defaults to 30 000. Not applied to a custom {@link fetch}.
   */
  timeoutMs?: number;

  /**
   * The list of products supported by this crawler config.
   */
  supportedProducts?: Products[];

  /**
   * Create the URL to crawl data from the product enum.
   * @param product The product enum to crawl from.
   * @param page The page number to be created.
   * @returns The request options of the link to be crawled.
   */
  path?(product: Products, page: number): RequestOptions | null;

  /**
   * The custom fetch function for getting the data page ready
   * to extract data in the {@link extract} functions.
   * If none specified, the crawler uses the default {@link fetch} function of Node
   * @params request The request object to fetch object from.
   * @returns The {@link Fetched} object specified.
   */
  fetch?: FetchFunction<Fetched>;

  /**
   * Extract the data list from the response object.
   * @returns The list array of {@link Raw}
   */
  extract: ExtractFunction<Raw, Fetched>;

  /**
   * Parse each item from the result of the extract function to the useful data.
   * @param raw The raw data object to parse from.
   * @param info The crawl info linked to the raw info.
   * @returns The {@link Final} object parsed from the {@link raw} parameter.
   */
  parse?: ParseFunction<Raw, Final>;
}

/**
 * Specify if the parameter object is a scraper config usable to start a crawl:
 * it needs a domain, `path` to create the seed requests and `extract`. `parse` is optional.
 * @param object The object to specify.
 * @returns True if object implements {@link APIWebsiteInfo}.
 */
function isAPIWebsiteInfo(object?: any): object is APIWebsiteInfo<unknown, unknown> {
  return Boolean(
    object &&
    typeof object === "object" &&
    typeof object.domain === "string" &&
    typeof object.path === "function" &&
    typeof object.extract === "function" &&
    (object.parse === undefined || typeof object.parse === "function")
  );
}

/**
 * Specify if the parameter is a {@link CrawlInfo} already inside the pipeline,
 * as opposed to raw {@link RequestOptions}.
 */
function isCrawlInfoObject(object?: any): object is CrawlInfo {
  return Boolean(
    object &&
    typeof object === "object" &&
    Object.values(InternalStage).includes(object.stage) &&
    object.data &&
    typeof object.data === "object"
  );
}

export interface CrawlStorageAdapter<T = any> {
  initialize(domain: string, product: Products): Promise<void> | void;
  write(domain: string, product: Products, items: T[]): Promise<void> | void;
  finalize(domain: string, product: Products): Promise<void> | void;
}

export function isCrawlStorageAdapter(object: any): object is CrawlStorageAdapter<any> {
  return (
    object &&
    typeof object.initialize === "function" &&
    typeof object.write === "function" &&
    typeof object.finalize === "function"
  );
}

export interface CrawlCache {
  set<T = any>(key: string, value: T): Promise<void> | void;
  get<T = any>(key: string): Promise<T> | T;
  delete(key: string): Promise<void> | void;
  /** Release everything the cache holds, e.g. its temp directory. */
  dispose?(): void;
}

export type { APIWebsiteInfo, CrawlInfo, CrawlMeta, RequestObject, RequestOptions, ErrorObject };

export { InternalStage, isAPIWebsiteInfo, isCrawlInfoObject };

/**
 * The part of a {@link CrawlInfo} worth sending to the parent process: identifies the
 * request without the raw item or parsed result it may carry.
 */
export function summarizeCrawlInfo(info: CrawlInfo) {
  return {
    product: info.product,
    stage: info.stage,
    request: info.request,
    data: { [InternalStage.Init]: info.data?.[InternalStage.Init] },
  };
}
