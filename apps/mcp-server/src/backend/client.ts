export type QueryValue = string | number | boolean | (string | number)[] | undefined;
export type Query = Record<string, QueryValue>;

/** A failed backend call, with a message that is safe to show to the model. */
export class BackendError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: unknown
  ) {
    super(message);
    this.name = "BackendError";
  }
}

export interface BackendClient {
  get<T = unknown>(path: string, query?: Query): Promise<T>;
  post<T = unknown>(path: string, body: unknown, query?: Query): Promise<T>;
}

export interface BackendClientOptions {
  baseUrl: string;
  timeoutMs: number;
  fetch?: typeof fetch;
}

/** Build a URL path from segments, encoding each one. */
export function apiPath(...segments: (string | undefined)[]): string {
  return (
    "/" +
    segments
      .filter((segment): segment is string => !!segment)
      .map(encodeURIComponent)
      .join("/")
  );
}

function toSearchParams(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, String(item));
    }
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** Pull the human-readable message out of a NestJS error body. */
function errorMessage(body: unknown): string | undefined {
  if (typeof body === "string") return body.trim() || undefined;
  if (body && typeof body === "object" && "message" in body) {
    const { message } = body as { message: unknown };
    if (Array.isArray(message)) return message.map(String).join("; ");
    if (typeof message === "string") return message;
  }
  return undefined;
}

/**
 * fetch reports network failures as "fetch failed" with the real reason in `cause`,
 * sometimes an AggregateError with an empty message (one error per address tried).
 */
function describeNetworkError(error: unknown): string {
  let cause = (error as { cause?: unknown })?.cause ?? error;
  if (cause instanceof AggregateError && cause.errors.length > 0) cause = cause.errors[0];

  const { code, message, name } = (cause ?? {}) as {
    code?: unknown;
    message?: unknown;
    name?: unknown;
  };
  if (typeof code === "string" && code) return code;
  if (typeof message === "string" && message) return message;
  if (typeof name === "string" && name) return name;
  return String(cause);
}

const CSRF_COOKIE = "CSRF_Token";
const CSRF_REFUSED = "Invalid CSRF token.";

/** The cookie and the header which show that a request is not forged. They carry the same token. */
function csrfHeaders(response: Response): Record<string, string> | undefined {
  const cookie = response.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .find((pair) => pair.startsWith(`${CSRF_COOKIE}=`));
  if (!cookie) return undefined;

  return { cookie, "x-csrf-token": decodeURIComponent(cookie.slice(CSRF_COOKIE.length + 1)) };
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function createBackendClient(options: BackendClientOptions): BackendClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetchImpl = options.fetch ?? fetch;

  /** Send a request, and turn every failure into a {@link BackendError}. */
  async function send(
    method: string,
    path: string,
    { query, body, headers }: { query?: Query; body?: unknown; headers?: Record<string, string> }
  ) {
    const url = `${baseUrl}${path}${toSearchParams(query)}`;

    let response: Response;
    let payload: unknown;
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          accept: "application/json",
          ...(body === undefined ? {} : { "content-type": "application/json" }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(options.timeoutMs),
      });
      payload = await readBody(response);
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new BackendError(`The backend did not respond within ${options.timeoutMs}ms.`);
      }
      throw new BackendError(`Could not reach the backend (${describeNetworkError(error)}).`);
    }

    if (!response.ok) {
      const detail = errorMessage(payload) ?? response.statusText;
      throw new BackendError(
        `The backend answered ${response.status}${detail ? `: ${detail}` : ""}`,
        response.status,
        payload
      );
    }

    return { response, payload };
  }

  let csrf: Promise<Record<string, string>> | undefined;

  /** The backend refuses a POST without its CSRF token. One is kept for all the requests. */
  function getCsrfHeaders() {
    csrf ??= send("GET", "/auth/csrf", {})
      .then(({ response }) => {
        const headers = csrfHeaders(response);
        if (!headers) throw new BackendError("The backend did not give a CSRF token.");
        return headers;
      })
      .catch((error) => {
        // The next request asks again.
        csrf = undefined;
        throw error;
      });
    return csrf;
  }

  async function post<T>(path: string, body: unknown, query?: Query): Promise<T> {
    const token = getCsrfHeaders();
    try {
      const { payload } = await send("POST", path, { query, body, headers: await token });
      return payload as T;
    } catch (error) {
      const refused =
        error instanceof BackendError &&
        error.status === 403 &&
        errorMessage(error.body) === CSRF_REFUSED;
      if (!refused) throw error;
    }

    // The token is no longer good, as when the backend has a new secret: once more with a new one.
    if (csrf === token) csrf = undefined;
    const headers = await getCsrfHeaders();
    return (await send("POST", path, { query, body, headers })).payload as T;
  }

  return {
    get: async <T>(path: string, query?: Query) =>
      (await send("GET", path, { query })).payload as T,
    post,
  };
}
