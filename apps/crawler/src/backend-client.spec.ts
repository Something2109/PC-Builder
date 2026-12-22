import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

type BackendClient = typeof import("./backend-client");

const logDir = mkdtempSync(path.join(tmpdir(), "crawler-backend-client-"));
let client: BackendClient;
let fetchMock: jest.SpyInstance;

/** A fetch response with this status. */
const reply = (status: number, body = "") => new Response(body || null, { status });

beforeAll(() => {
  // The module reads its configuration when loaded
  process.env.CRAWLER_LOG_DIR = logDir;
  process.env.BACKEND_URL = "http://backend.test/api/";
  process.env.CRAWLER_INGEST_TOKEN = "tok";
  jest.isolateModules(() => {
    client = require("./backend-client");
  });
});

afterAll(() => rmSync(logDir, { recursive: true, force: true }));

beforeEach(() => {
  fetchMock = jest.spyOn(global, "fetch");
  jest.spyOn(console, "warn").mockImplementation();
  jest.spyOn(console, "error").mockImplementation();
});
afterEach(() => jest.restoreAllMocks());

describe("configuration", () => {
  it("drops the trailing slash of the backend URL and sends the token", () => {
    expect(client.BACKEND_URL).toBe("http://backend.test/api");
    expect(client.backendHeaders["x-crawler-token"]).toBe("tok");
  });
});

describe("isRetryableStatus", () => {
  it.each([500, 502, 503, 408, 429])("retries %i", (status) => {
    expect(client.isRetryableStatus(status)).toBe(true);
  });
  it.each([400, 401, 403, 404, 422])("does not retry %i", (status) => {
    expect(client.isRetryableStatus(status)).toBe(false);
  });
});

describe("fetchWithRetry", () => {
  it("returns a client error at once", async () => {
    fetchMock.mockResolvedValue(reply(403));
    const response = await client.fetchWithRetry("http://x", {}, 3, 1);
    expect(response.status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries server errors until one succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(503))
      .mockResolvedValueOnce(reply(503))
      .mockResolvedValueOnce(reply(200));
    const response = await client.fetchWithRetry("http://x", {}, 3, 1);
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after the retries and returns the last response", async () => {
    fetchMock.mockResolvedValue(reply(500));
    const response = await client.fetchWithRetry("http://x", {}, 3, 1);
    expect(response.status).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("retries network errors, then throws the last one", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(client.fetchWithRetry("http://x", {}, 2, 1)).rejects.toThrow("fetch failed");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("recovers from a network error", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(reply(200));
    expect((await client.fetchWithRetry("http://x", {}, 3, 1)).status).toBe(200);
  });
});

describe("createBackendBatcher", () => {
  const newBatcher = (undeliveredFile: string, maxSize = 2) =>
    client.createBackendBatcher<{ n: number }>({
      endpoint: "/crawler/ingest",
      key: "items",
      maxSize,
      undeliveredFile,
      retryDelayMs: 1,
      batchDelayMs: 20,
    });

  /** The records of every batch sent. */
  const sentBatches = () =>
    fetchMock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string).items);

  it("posts a full batch at once, to the endpoint, with the token", async () => {
    fetchMock.mockResolvedValue(reply(201));
    const batcher = newBatcher("undelivered/full.jsonl");
    batcher.add({ n: 1 });
    batcher.add({ n: 2 });
    await new Promise((resolve) => setImmediate(resolve));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://backend.test/api/crawler/ingest");
    expect((init as RequestInit).headers).toMatchObject({ "x-crawler-token": "tok" });
    expect(sentBatches()).toEqual([[{ n: 1 }, { n: 2 }]]);
  });

  it("sends a partial batch after the batch delay", async () => {
    fetchMock.mockResolvedValue(reply(201));
    const batcher = newBatcher("undelivered/partial.jsonl", 10);
    batcher.add({ n: 1 });
    expect(fetchMock).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(sentBatches()).toEqual([[{ n: 1 }]]);
  });

  it("does nothing when flushed empty", async () => {
    await newBatcher("undelivered/empty.jsonl").flush();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps a refused batch in the undelivered file", async () => {
    fetchMock.mockResolvedValue(reply(403, "Invalid internal service token."));
    const batcher = newBatcher("undelivered/refused.jsonl", 10);
    batcher.add({ n: 1 });
    batcher.add({ n: 2 });
    await batcher.flush();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const lines = readFileSync(path.join(logDir, "undelivered/refused.jsonl"), "utf8").trim();
    expect(lines.split("\n").map((line) => JSON.parse(line))).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it("keeps a batch the backend could not be reached for", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const batcher = newBatcher("undelivered/unreachable.jsonl", 10);
    batcher.add({ n: 3 });
    await batcher.flush();

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(readFileSync(path.join(logDir, "undelivered/unreachable.jsonl"), "utf8")).toBe(
      '{"n":3}\n'
    );
  });
});
