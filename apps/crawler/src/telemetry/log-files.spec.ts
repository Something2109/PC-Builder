import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

type LogFiles = typeof import("./log-files");

const logDir = mkdtempSync(path.join(tmpdir(), "crawler-log-files-"));
let logFiles: LogFiles;

beforeAll(() => {
  process.env.CRAWLER_LOG_DIR = logDir;
  delete process.env.CRAWLER_LOG_RETENTION_DAYS;
  jest.isolateModules(() => {
    logFiles = require("./log-files");
  });
});

afterAll(() => rmSync(logDir, { recursive: true, force: true }));

/** Create a file last written this many days ago. */
function fileAged(relativePath: string, days: number): string {
  const file = path.join(logDir, relativePath);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, "x");
  const time = (Date.now() - days * 24 * 60 * 60 * 1000) / 1000;
  utimesSync(file, time, time);
  return file;
}

describe("runFileId", () => {
  it("uses the session id, made safe for a file name", () => {
    expect(logFiles.runFileId("3f2a-91")).toBe("3f2a-91");
    expect(logFiles.runFileId("a/b:c d")).toBe("a_b_c_d");
  });

  it("falls back to a timestamped run id", () => {
    expect(logFiles.runFileId()).toMatch(/^run-\d{4}-\d{2}-\d{2}T[\w.-]+$/);
  });
});

describe("appendJsonLines", () => {
  it("creates the folders and appends one JSON line per record", async () => {
    await logFiles.appendJsonLines("undelivered/s1-items.jsonl", [{ n: 1 }]);
    const file = await logFiles.appendJsonLines("undelivered/s1-items.jsonl", [{ n: 2 }, { n: 3 }]);

    expect(file).toBe(path.join(logDir, "undelivered/s1-items.jsonl"));
    expect(readFileSync(file, "utf8")).toBe('{"n":1}\n{"n":2}\n{"n":3}\n');
  });
});

describe("pruneOldLogs", () => {
  it("deletes files older than 14 days, in sub folders too, and keeps the others", async () => {
    const old = fileAged("monitor-old.log", 15);
    const oldNested = fileAged("undelivered/old-items.jsonl", 30);
    const recent = fileAged("monitor-recent.log", 13);

    expect(await logFiles.pruneOldLogs()).toBe(2);
    expect(existsSync(old)).toBe(false);
    expect(existsSync(oldNested)).toBe(false);
    expect(existsSync(recent)).toBe(true);
  });

  it("returns 0 for a missing folder", async () => {
    expect(await logFiles.pruneOldLogs(path.join(logDir, "missing"))).toBe(0);
  });
});
