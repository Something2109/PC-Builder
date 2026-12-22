import { createWriteStream, WriteStream, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { Writable, WritableOptions } from "node:stream";

import { CrawlInfo, ErrorObject, InternalStage } from "../types/interface";
import { LOG_DIR, runFileId } from "./log-files";
import { safeStringify } from "./safe-json";

/** Minimum time between two progress messages sent to the parent process. */
const PROGRESS_INTERVAL_MS = 500;

type MonitorOptions = WritableOptions & {
  logPath?: string;
  /** Suffix of the log file name, one file per crawl run. */
  fileId?: string;
};

/**
 * A Writable stream that acts as a logging monitor.
 * It consumes the aggregated stream from the crawler and writes formatted logs to a file,
 * one per crawl run (monitor-<session id>.log).
 */
export class StreamMonitor extends Writable {
  private readonly logStream: WriteStream;
  private readonly stats: Record<InternalStage, number> & {
    failed: number;
    success: number;
  };
  private lastProgressAt = 0;
  private progressTimer?: NodeJS.Timeout;

  constructor(options?: MonitorOptions) {
    const { logPath, fileId, ...writableOptions } = options ?? {};
    super({ objectMode: true, ...writableOptions });
    const logDir = logPath ?? LOG_DIR;

    if (!existsSync(logDir)) {
      mkdirSync(logDir, { recursive: true });
    }

    this.logStream = createWriteStream(path.join(logDir, `monitor-${fileId ?? runFileId()}.log`), {
      flags: "a",
    });

    this.stats = {
      [InternalStage.Init]: 0,
      [InternalStage.Fetch]: 0,
      [InternalStage.Extract]: 0,
      [InternalStage.Parse]: 0,
      failed: 0,
      success: 0,
    };
  }

  /**
   * Writes a log entry.
   * Extracts details from the chunk and appends a formatted log line to the file.
   * @param chunk The log event/object.
   * @param encoding Encoding (ignored).
   * @param callback Callback when write is complete.
   */
  _write(chunk: any, encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    const timestamp = new Date().toISOString();
    const { type, message } = this.getLogDetails(chunk); // This will now also update stats

    const statsLog = `[${Object.entries(this.stats)
      .map(([k, v]) => `${k}:${v}`)
      .join(" ")}]`;

    const logLine = `[${timestamp}] ${statsLog} [${type}] ${message}\n`;
    this.logStream.write(logLine, (err) => {
      this.scheduleProgress();
      callback(err);
    });
  }

  /**
   * Send progress to the parent at most once per {@link PROGRESS_INTERVAL_MS}, plus a
   * trailing update, instead of one IPC message for every pipeline event.
   */
  private scheduleProgress() {
    if (!process.connected || this.progressTimer) return;

    const elapsed = Date.now() - this.lastProgressAt;
    if (elapsed >= PROGRESS_INTERVAL_MS) {
      this.sendProgress();
    } else {
      this.progressTimer = setTimeout(() => {
        this.progressTimer = undefined;
        this.sendProgress();
      }, PROGRESS_INTERVAL_MS - elapsed);
    }
  }

  private sendProgress() {
    this.lastProgressAt = Date.now();
    if (process.connected) {
      process.send?.({ progress: { ...this.stats } });
    }
  }

  /**
   * Helper to extract log type and message from a chunk.
   * @param chunk The event object (Fetch, Parse, Extract, Error, etc.).
   * @returns Object containing log type and message string.
   */
  private getLogDetails(chunk: ErrorObject | CrawlInfo): {
    type: string;
    message: string;
  } {
    if (chunk instanceof Error || "error" in chunk) {
      this.stats.failed++;
      const err = chunk instanceof Error ? chunk : chunk.error;
      return {
        type: "ERROR",
        message: err.message || safeStringify(err),
      };
    }

    this.stats[chunk.stage]++;
    if (chunk.stage === InternalStage.Parse) this.stats.success++;
    const type = chunk.stage.toUpperCase();

    let message = "";
    switch (chunk.stage) {
      case InternalStage.Init: {
        message = `Initiated info from ${safeStringify(chunk.request)}`;
        break;
      }
      case InternalStage.Fetch: {
        message = `Fetched ${chunk.data[InternalStage.Init].url.toString()}`;
        break;
      }
      case InternalStage.Extract: {
        message = `Extracted raw item from ${chunk.data[InternalStage.Init].url}`;
        break;
      }
      case InternalStage.Parse:
        message = `Parsed data: ${safeStringify(chunk.data[InternalStage.Parse]).substring(0, 50)}...`;
        break;
    }

    return { type, message };
  }

  /**
   * Finalizes the monitor stream.
   * Sends the final progress and closes the file write stream.
   * @param callback Callback when finished.
   */
  _final(callback: (error?: Error | null) => void): void {
    clearTimeout(this.progressTimer);
    this.progressTimer = undefined;
    this.sendProgress();
    this.logStream.end(callback);
  }
}
