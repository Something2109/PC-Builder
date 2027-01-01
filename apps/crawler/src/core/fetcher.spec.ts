import { DEFAULT_TIMEOUT_MS, defaultStealthFetch } from "./fetcher";
import { FetchError } from "./retry";

describe("defaultStealthFetch", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("exports the default timeout constant", () => {
    expect(DEFAULT_TIMEOUT_MS).toBe(30_000);
  });

  it("injects stealth headers, merges caller headers and attaches a timeout signal", async () => {
    const okResponse = new Response("ok", { status: 200 });
    fetchSpy.mockResolvedValue(okResponse);

    const res = await defaultStealthFetch({
      url: new URL("https://example.com/page"),
      headers: { "X-Custom": "1", Accept: "application/json" },
    });

    expect(res).toBe(okResponse);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, options] = fetchSpy.mock.calls[0] as [URL, RequestInit];
    expect(calledUrl.toString()).toBe("https://example.com/page");
    expect(options.headers).toMatchObject({
      Referer: "https://example.com/",
      "X-Custom": "1",
      Accept: "application/json",
    });
    expect((options.headers as Record<string, string>)["User-Agent"]).toMatch(/Mozilla\/5\.0/);
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("preserves a caller-supplied AbortSignal", async () => {
    const controller = new AbortController();
    fetchSpy.mockResolvedValue(new Response("ok", { status: 200 }));

    await defaultStealthFetch({
      url: new URL("https://example.com/"),
      signal: controller.signal,
    });

    const [, options] = fetchSpy.mock.calls[0] as [URL, RequestInit];
    expect(options.signal).toBe(controller.signal);
  });

  it("cancels the body and throws FetchError with status and Retry-After on non-OK responses", async () => {
    const cancel = jest.fn().mockRejectedValue(new Error("cancel failed"));
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      headers: new Headers({ "retry-after": "5" }),
      body: { cancel },
    } as unknown as Response);

    const error = await defaultStealthFetch({
      url: new URL("https://example.com/limited"),
    }).catch((err: unknown) => err);

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(error).toBeInstanceOf(FetchError);
    expect(error).toMatchObject({
      status: 429,
      retryAfterMs: 5000,
      message: "Fetch failed for URL: https://example.com/limited - Status: 429 Too Many Requests",
    });
  });
});
