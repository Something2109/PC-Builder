import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { finished } from "node:stream/promises";

import { InternalStage } from "../types/interface";
import { ErrorHandler, MAX_TRACE_PAYLOAD, truncatePayload } from "./error-handler";
import { StreamMonitor } from "./monitor";

const logDir = mkdtempSync(path.join(tmpdir(), "crawler-run-logs-"));
afterAll(() => rmSync(logDir, { recursive: true, force: true }));

describe("truncatePayload", () => {
  it("keeps a payload within the limit as it is", () => {
    const payload = "x".repeat(MAX_TRACE_PAYLOAD);
    expect(truncatePayload(payload)).toBe(payload);
  });

  it("cuts a longer payload and says how much was left out", () => {
    const result = truncatePayload("x".repeat(MAX_TRACE_PAYLOAD + 1234));
    expect(result.startsWith("x".repeat(MAX_TRACE_PAYLOAD))).toBe(true);
    expect(result.endsWith("... [truncated 1234 characters]")).toBe(true);
  });
});

describe("per-run log files", () => {
  it("writes the monitor log of a run to monitor-<run>.log", async () => {
    const monitor = new StreamMonitor({ logPath: logDir, fileId: "sess-1" });
    monitor.end({
      stage: InternalStage.Init,
      request: "http://shop.example/cpu",
      product: "CPU",
      data: {},
    });
    await finished(monitor);

    const file = path.join(logDir, "monitor-sess-1.log");
    expect(readFileSync(file, "utf8")).toMatch(/\[INIT\] Initiated info from/);
  });

  it("writes failed requests of a run to failed_requests-<run>.jsonl", async () => {
    const handler = new ErrorHandler({ path: logDir, fileId: "sess-2", sessionId: "sess-2" });
    handler.end({
      info: {
        stage: InternalStage.Init,
        request: "http://shop.example/cpu",
        product: "CPU",
        data: {},
      },
      error: new Error("boom"),
    });
    await finished(handler);

    const file = path.join(logDir, "failed_requests-sess-2.jsonl");
    expect(existsSync(file)).toBe(true);
    const line = JSON.parse(readFileSync(file, "utf8").trim());
    expect(line.error.message).toBe("boom");
    expect(line.failedStage).toBe(InternalStage.Fetch);
  });
});
