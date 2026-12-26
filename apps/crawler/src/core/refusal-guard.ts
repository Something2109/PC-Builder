import { MAX_RETRY_AFTER_MS } from "./retry";

/** How a website says that it does not want the requests. */
const REFUSED_STATUSES = [403, 429];

/** Refused requests in a row, retries included, before the crawl of a website stops. */
export const MAX_REFUSALS = 5;

/** No `status`, so it is not retried. */
export class RefusedError extends Error {
  constructor(host: string, reason: string) {
    super(`Stopped: ${host} ${reason}. Leave it alone for some hours.`);
    this.name = "RefusedError";
  }
}

/**
 * Stops asking a website which refuses the requests, for the rest of the crawl: going on
 * only makes the refusal last longer.
 */
export class RefusalGuard {
  private readonly refused = new Map<string, number>();
  private readonly stopped = new Map<string, RefusedError>();

  /** @throws When the crawl of this website is stopped. */
  check(host: string) {
    const error = this.stopped.get(host);
    if (error) throw error;
  }

  /** @throws When the crawl of any website was stopped. */
  checkAll() {
    for (const error of this.stopped.values()) throw error;
  }

  /** Send a request, and count it when it is refused. */
  async watch<T>(host: string, send: () => Promise<T>): Promise<T> {
    try {
      const response = await send();
      this.refused.delete(host);
      return response;
    } catch (error) {
      const { status, retryAfterMs = 0 } = error as { status?: number; retryAfterMs?: number };
      if (!status || !REFUSED_STATUSES.includes(status)) throw error;

      const count = (this.refused.get(host) ?? 0) + 1;
      this.refused.set(host, count);
      if (retryAfterMs > MAX_RETRY_AFTER_MS) {
        this.stop(host, `asked to wait ${Math.ceil(retryAfterMs / 60_000)} minutes`);
      } else if (count >= MAX_REFUSALS) {
        this.stop(host, `refused ${count} requests in a row (status ${status})`);
      }
      this.check(host);
      throw error;
    }
  }

  private stop(host: string, reason: string) {
    if (!this.stopped.has(host)) this.stopped.set(host, new RefusedError(host, reason));
  }
}
