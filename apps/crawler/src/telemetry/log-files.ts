import { appendFile, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";

/** The folder crawl logs are written to, relative to the working directory. */
export const LOG_DIR = process.env.CRAWLER_LOG_DIR || "./logs";

/** Days a log file is kept after its last write. */
const RETENTION_DAYS = Number(process.env.CRAWLER_LOG_RETENTION_DAYS) || 14;

/**
 * A name safe to use in a file name for a crawl run: its session id, or a timestamp for a
 * run started without one (e.g. from the command line).
 */
export function runFileId(sessionId?: string): string {
  const id = sessionId || `run-${new Date().toISOString()}`;
  return id.replace(/[^\w.-]+/g, "_");
}

/**
 * Append records, one JSON line each, to a file under {@link LOG_DIR}.
 * Used to keep batches the backend could not take, so they can be replayed by hand.
 */
export async function appendJsonLines(relativePath: string, records: unknown[]): Promise<string> {
  const file = path.join(LOG_DIR, relativePath);
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, records.map((record) => JSON.stringify(record)).join("\n") + "\n");
  return file;
}

/**
 * Delete the files under {@link LOG_DIR} (sub folders included) not written to for
 * longer than the retention period. Files are per crawl run, so none is still open.
 * @returns The number of files deleted.
 */
export async function pruneOldLogs(dir = LOG_DIR): Promise<number> {
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  let deleted = 0;

  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0; // No log folder yet
  }

  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    try {
      if (entry.isDirectory()) {
        deleted += await pruneOldLogs(entryPath);
      } else if (entry.isFile() && (await stat(entryPath)).mtimeMs < cutoff) {
        await rm(entryPath);
        deleted++;
      }
    } catch {
      // A file removed or locked meanwhile is left for the next run
    }
  }
  return deleted;
}
