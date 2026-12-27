import {
  CrawledPart,
  CrawlerSession,
  CrawlIngestItem,
  CrawlState,
  Products,
  ScraperType,
} from "@pc-builder/shared";
import { fork, ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { createBackendBatcher } from "./backend-client";
import { ScraperEntry } from "./core/registry";
import { pruneOldLogs, runFileId } from "./telemetry/log-files";

/** The last session of each scraper, by its name. */
export const activeSessions = new Map<string, { child: ChildProcess; session: CrawlerSession }>();

/** Errors kept per session for the dashboard; older ones are dropped. */
const MAX_SESSION_ERRORS = 100;

export const isCrawling = (name: string) =>
  activeSessions.get(name)?.session.state === CrawlState.CRAWLING;

/**
 * Crawl a website in a child process, and send what it finds to the backend.
 * @param products Every product of the scraper by default.
 * @param knownFile The products to leave out, from {@link saveKnownParts}.
 * @returns The session, and a promise which ends with it, whatever its result.
 */
export function startSession(
  scraper: ScraperEntry,
  products?: Products[],
  knownFile?: string
): { session: CrawlerSession; done: Promise<void> } {
  const { name } = scraper;
  const productsToCrawl = products ?? scraper.supportedProducts;

  const sessionId = randomUUID();
  void pruneOldLogs();

  // Spawn child process
  const indexScript = fs.existsSync(path.join(__dirname, "index.ts"))
    ? path.join(__dirname, "index.ts")
    : path.join(__dirname, "index.js");

  const args = ["--path", scraper.path, "--product", ...productsToCrawl, "--session-id", sessionId];
  if (knownFile) args.push("--known", knownFile);

  const child = fork(indexScript, args, {
    execArgv: indexScript.endsWith(".ts")
      ? ["-r", "ts-node/register", "-r", "tsconfig-paths/register"]
      : [],
  });

  const session: CrawlerSession = {
    sessionId,
    name,
    domain: scraper.domain,
    type: scraper.type,
    products: productsToCrawl,
    state: CrawlState.CRAWLING,
    progress: {
      init: 0,
      fetch: 0,
      extract: 0,
      parse: 0,
      success: 0,
      failed: 0,
    },
    errors: [],
    startTime: new Date(),
  };

  activeSessions.set(name, { child, session });

  // Results and traces are sent to the backend in batches
  const fileId = runFileId(sessionId);
  const items = createBackendBatcher<CrawlIngestItem>({
    endpoint: "/crawler/ingest",
    key: "items",
    maxSize: 100,
    undeliveredFile: `undelivered/${fileId}-items.jsonl`,
  });
  const parts = createBackendBatcher<CrawledPart>({
    endpoint: "/crawler/parts",
    key: "parts",
    maxSize: 100,
    undeliveredFile: `undelivered/${fileId}-parts.jsonl`,
  });
  const traces = createBackendBatcher<unknown>({
    endpoint: "/crawler/trace",
    key: "traces",
    maxSize: 50,
    undeliveredFile: `undelivered/${fileId}-traces.jsonl`,
  });

  child.on("message", (message: any) => {
    if (message.progress) {
      session.progress = message.progress;
    } else if (message.result) {
      const { product, data, request } = message.info;
      const url = data.init?.url || request?.url || request;
      if (scraper.type === ScraperType.PARTS) {
        const record = message.result;
        parts.add({ scraper: name, sessionId, product, url: record.url ?? url, record });
      } else {
        items.add({ result: message.result, info: { product, url } });
      }
    } else if (message.trace) {
      traces.add(message.trace);
    } else if (message.error) {
      // Keep the latest errors only; progress.failed holds the total
      session.errors.push(message.error);
      if (session.errors.length > MAX_SESSION_ERRORS) {
        session.errors.splice(0, session.errors.length - MAX_SESSION_ERRORS);
      }
    }
  });

  const done = new Promise<void>((resolve) => {
    child.on("exit", (code, signal) => {
      const sent = Promise.all([items.flush(), parts.flush(), traces.flush()]);
      // A session stopped through /stop keeps its STOPPED state whatever the exit code is
      if (session.state === CrawlState.CRAWLING) {
        session.state = code === 0 ? CrawlState.COMPLETED : CrawlState.FAILED;
        session.endTime = new Date();
      }
      console.log(
        `[Crawler Server] Scraper '${name}' exited with code ${code}${signal ? ` (${signal})` : ""}`
      );
      void sent.finally(resolve);
    });
  });

  return { session, done };
}
