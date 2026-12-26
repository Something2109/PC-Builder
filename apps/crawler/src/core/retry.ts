/** HTTP statuses worth retrying: timeouts, rate limiting and server-side failures. */
const RETRYABLE_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

/** Longest wait accepted from a `Retry-After` header. */
export const MAX_RETRY_AFTER_MS = 60_000;

/**
 * Error thrown for a non-OK HTTP response. Custom fetch functions can throw it (or any
 * error with a numeric `status`) to take part in the retry policy.
 */
export class FetchError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = "FetchError";
  }
}

/**
 * Parse a `Retry-After` header, given either in seconds or as an HTTP date.
 * @returns The delay in milliseconds, or undefined when absent or invalid.
 */
export function parseRetryAfter(header: string | null | undefined): number | undefined {
  if (!header) return undefined;

  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);

  const date = Date.parse(header);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, date - Date.now());
}

/**
 * Whether a failed attempt may succeed when repeated: a retryable HTTP status, a timeout,
 * or a network failure (Node's fetch reports those as a `TypeError`).
 */
export function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const status = (error as { status?: unknown }).status;
  if (typeof status === "number") return RETRYABLE_STATUSES.has(status);

  const name = (error as { name?: unknown }).name;
  return name === "TypeError" || name === "TimeoutError" || name === "AbortError";
}

/**
 * Run `attempt` until it succeeds, retrying retryable errors with exponential backoff
 * (base delay doubled each time, ±20% jitter) or the server's `Retry-After` when given.
 * @param attempt The operation; receives the attempt number, starting at 0.
 * @param options retries: extra attempts after the first; baseDelayMs: first backoff delay.
 */
export async function withRetry<T>(
  attempt: (attemptNumber: number) => Promise<T>,
  options: { retries: number; baseDelayMs?: number }
): Promise<T> {
  const baseDelayMs = options.baseDelayMs ?? 1000;

  for (let attemptNumber = 0; ; attemptNumber++) {
    try {
      return await attempt(attemptNumber);
    } catch (error) {
      if (attemptNumber >= options.retries || !isRetryableError(error)) throw error;

      const retryAfterMs = (error as { retryAfterMs?: unknown }).retryAfterMs;
      const delayMs =
        typeof retryAfterMs === "number"
          ? Math.min(retryAfterMs, MAX_RETRY_AFTER_MS)
          : baseDelayMs * 2 ** attemptNumber * (0.8 + Math.random() * 0.4);

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
