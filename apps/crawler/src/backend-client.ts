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
