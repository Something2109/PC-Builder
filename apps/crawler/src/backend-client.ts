import { appendJsonLines } from "./telemetry/log-files";

/** Client for the backend's internal crawler endpoints, shared by the server and scripts. */

/** The backend API base URL, global "/api" prefix included. */
export const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:3000/api").replace(
  /\/+$/,
  ""
);
/** Token shared with the backend, required by its internal ingest endpoints. */
export const CRAWLER_INGEST_TOKEN = process.env.CRAWLER_INGEST_TOKEN;

if (!CRAWLER_INGEST_TOKEN) {
  console.warn(
    "[Crawler] CRAWLER_INGEST_TOKEN is not set: the backend will refuse crawled items and traces."
  );
}

/** Headers of a JSON request to the backend's internal crawler endpoints. */
export const backendHeaders: Record<string, string> = {
  "Content-Type": "application/json",
  ...(CRAWLER_INGEST_TOKEN ? { "x-crawler-token": CRAWLER_INGEST_TOKEN } : {}),
};

/**
 * Whether a failed response may succeed when sent again: server errors, timeouts and rate
 * limits. Other 4xx (bad token, validation, missing route) fail the same way every time.
 */
export function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408 || status === 429;
}

/**
 * Fetch with retries and exponential backoff, on network errors and retryable statuses only.
 * @returns The last response, which may not be ok.
 * @throws The network error of the last attempt.
 */
export async function fetchWithRetry(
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
      `[Crawler] Request to ${url} failed with ${reason}. Retrying in ${wait}ms... (${retriesLeft} retries left)`,
      ...(error ? [error] : [])
    );
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

/** Log a backend response that was not ok, with its status and body. */
export async function logFailedResponse(what: string, response: globalThis.Response) {
  const body = await response.text().catch(() => "");
  console.error(
    `[Crawler] Failed to ${what}: ${response.status} ${response.statusText}${body ? ` - ${body.slice(0, 500)}` : ""}`
  );
}

/** Longest time a batch waits for more records before it is sent. */
export const BATCH_DELAY_MS = 1500;

/**
 * Collect records and post them to a backend endpoint in batches, sent once a batch is full
 * or has waited {@link BATCH_DELAY_MS}. A batch the backend does not take, after retries,
 * is appended to a file under the log folder instead of being lost.
 */
export function createBackendBatcher<T>(options: {
  /** Backend path, after the API base URL. */
  endpoint: string;
  /** Property of the request body holding the batch. */
  key: string;
  maxSize: number;
  /** Where undelivered batches go, relative to the log folder. */
  undeliveredFile: string;
  /** First wait between retries of a batch, doubled on each retry. */
  retryDelayMs?: number;
  /** Longest time a batch waits for more records. */
  batchDelayMs?: number;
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
      const response = await fetchWithRetry(
        `${BACKEND_URL}${options.endpoint}`,
        {
          method: "POST",
          headers: backendHeaders,
          body: JSON.stringify({ [options.key]: batch }),
        },
        3,
        options.retryDelayMs
      );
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
      timer = setTimeout(() => void flush(), options.batchDelayMs ?? BATCH_DELAY_MS);
    }
  };

  return { add, flush };
}
