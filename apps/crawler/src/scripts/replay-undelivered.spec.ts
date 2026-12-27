import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

type Replay = typeof import("./replay-undelivered");

const logDir = mkdtempSync(path.join(tmpdir(), "crawler-replay-"));
const undelivered = path.join(logDir, "undelivered");
let replay: Replay;
let fetchMock: jest.SpyInstance;

beforeAll(() => {
  process.env.CRAWLER_LOG_DIR = logDir;
  process.env.BACKEND_URL = "http://backend.test/api";
  process.env.CRAWLER_INGEST_TOKEN = "tok";
  jest.isolateModules(() => {
    replay = require("./replay-undelivered");
  });
});

afterAll(() => rmSync(logDir, { recursive: true, force: true }));

beforeEach(() => {
  rmSync(undelivered, { recursive: true, force: true });
  mkdirSync(undelivered, { recursive: true });
  fetchMock = jest.spyOn(global, "fetch");
  jest.spyOn(console, "log").mockImplementation();
  jest.spyOn(console, "warn").mockImplementation();
  jest.spyOn(console, "error").mockImplementation();
  process.exitCode = undefined;
});
afterEach(() => {
  jest.restoreAllMocks();
  process.exitCode = undefined;
});

/** Write an undelivered file of these records (strings are written as they are). */
function writeUndelivered(name: string, records: unknown[]): string {
  const file = path.join(undelivered, name);
  writeFileSync(
    file,
    records.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n") + "\n"
  );
  return file;
}

const readLines = (file: string) => readFileSync(file, "utf8").trim().split("\n").filter(Boolean);

/** The records of each request sent. */
const sentBodies = () =>
  fetchMock.mock.calls.map(([url, init]) => ({
    url,
    body: JSON.parse((init as RequestInit).body as string),
  }));

it("sends items in batches of 100 to the ingest endpoint and deletes the file", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
  const file = writeUndelivered(
    "s1-items.jsonl",
    Array.from({ length: 150 }, (_, n) => ({ n }))
  );

  await replay.main([]);

  const sent = sentBodies();
  expect(sent.map(({ url }) => url)).toEqual([
    "http://backend.test/api/crawler/ingest",
    "http://backend.test/api/crawler/ingest",
  ]);
  expect(sent.map(({ body }) => body.items.length)).toEqual([100, 50]);
  expect(existsSync(file)).toBe(false);
  expect(process.exitCode).toBeUndefined();
});

it("sends traces to the trace endpoint", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
  writeUndelivered("s1-traces.jsonl", [{ t: 1 }]);

  await replay.main([]);

  expect(sentBodies()).toEqual([
    { url: "http://backend.test/api/crawler/trace", body: { traces: [{ t: 1 }] } },
  ]);
});

it("writes refused records back and sets invalid lines aside", async () => {
  fetchMock
    .mockResolvedValueOnce(new Response(null, { status: 201 }))
    .mockResolvedValueOnce(new Response("validation failed", { status: 400 }));
  const records = Array.from({ length: 120 }, (_, n) => ({ n }));
  const file = writeUndelivered("s2-items.jsonl", [...records, "{broken"]);

  await replay.main([]);

  expect(readLines(file).map((line) => JSON.parse(line).n)).toEqual(
    records.slice(100).map(({ n }) => n)
  );
  expect(readLines(file + ".invalid")).toEqual(["{broken"]);
  expect(existsSync(file + ".replaying")).toBe(false);
  expect(process.exitCode).toBe(1);
});

it("keeps everything when the backend is unreachable", async () => {
  fetchMock.mockRejectedValue(new TypeError("fetch failed"));
  const file = writeUndelivered("s3-items.jsonl", [{ n: 1 }, { n: 2 }]);

  const result = await replay.replayFile(file, false, 1);

  expect(result).toEqual({ sent: 0, left: 2 });
  expect(readLines(file)).toEqual(['{"n":1}', '{"n":2}']);
});

it("picks up a file an interrupted run left half-replayed", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
  const leftover = writeUndelivered("s4-items.jsonl.replaying", [{ n: 9 }]);

  await replay.main([]);

  expect(sentBodies()[0].body.items).toEqual([{ n: 9 }]);
  expect(existsSync(leftover)).toBe(false);
});

it("only counts records on a dry run", async () => {
  const file = writeUndelivered("s5-items.jsonl", [{ n: 1 }]);

  await replay.main(["--dry-run"]);

  expect(fetchMock).not.toHaveBeenCalled();
  expect(readLines(file)).toEqual(['{"n":1}']);
});

it("refuses a file that is not an undelivered items or traces file", async () => {
  await replay.main([path.join(undelivered, "notes.txt")]);
  expect(process.exitCode).toBe(2);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("sends the parts of the brands to their own endpoint", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
  await replay.replayFile(writeUndelivered("s1-parts.jsonl", [{ n: 1 }]), false);
  expect(sentBodies()).toEqual([
    { url: "http://backend.test/api/crawler/parts", body: { parts: [{ n: 1 }] } },
  ]);
});
