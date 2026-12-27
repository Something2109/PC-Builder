/**
 * Send again the batches the crawler server could not deliver to the backend, kept in
 * <log folder>/undelivered/<session>-items.jsonl, <session>-parts.jsonl and
 * <session>-traces.jsonl.
 *
 * Usage: replay-undelivered [--dry-run] [file...]
 * Without files, every undelivered file is replayed. A file is deleted once the backend has
 * taken all its records; records it refuses are written back to the file for a later run,
 * and lines that are not valid JSON go to a "<file>.invalid" file. Exits with code 1 when
 * anything is left.
 *
 * Needs BACKEND_URL and CRAWLER_INGEST_TOKEN like the server, and CRAWLER_LOG_DIR when the
 * logs are not in ./logs.
 */
import { appendFile, readdir, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";

import { BACKEND_URL, backendHeaders, fetchWithRetry, logFailedResponse } from "../backend-client";
import { LOG_DIR } from "../telemetry/log-files";

/** Suffix of a file being replayed, so the server starts a new file meanwhile. */
const REPLAYING = ".replaying";

const KINDS = [
  { suffix: "-items.jsonl", endpoint: "/crawler/ingest", key: "items", batchSize: 100 },
  { suffix: "-parts.jsonl", endpoint: "/crawler/parts", key: "parts", batchSize: 100 },
  { suffix: "-traces.jsonl", endpoint: "/crawler/trace", key: "traces", batchSize: 50 },
] as const;

type Kind = (typeof KINDS)[number];

function kindOf(file: string): Kind | undefined {
  const name = file.endsWith(REPLAYING) ? file.slice(0, -REPLAYING.length) : file;
  return KINDS.find((kind) => name.endsWith(kind.suffix));
}

/** Every undelivered file, those left half-replayed by an earlier run included. */
async function listUndelivered(): Promise<string[]> {
  const dir = path.join(LOG_DIR, "undelivered");
  try {
    const names = await readdir(dir);
    return names.filter((name) => kindOf(name)).map((name) => path.join(dir, name));
  } catch {
    return [];
  }
}

/** Append records as JSON lines; does nothing for none. */
async function appendLines(file: string, lines: string[]) {
  if (lines.length > 0) await appendFile(file, lines.join("\n") + "\n");
}

/**
 * Replay one file.
 * @returns The number of records sent and left.
 */
export async function replayFile(
  file: string,
  dryRun: boolean,
  retryDelayMs?: number
): Promise<{ sent: number; left: number }> {
  const kind = kindOf(file)!;
  const original = file.endsWith(REPLAYING) ? file.slice(0, -REPLAYING.length) : file;

  // Take the file away from the server first: records it adds meanwhile go to a new file
  const working = original + REPLAYING;
  if (file !== working) await rename(file, working);

  const lines = (await readFile(working, "utf8")).split(/\r?\n/).filter((line) => line.trim());
  const records: unknown[] = [];
  const invalid: string[] = [];
  for (const line of lines) {
    try {
      records.push(JSON.parse(line));
    } catch {
      invalid.push(line);
    }
  }

  const label = path.basename(original);
  if (dryRun) {
    if (file !== working) await rename(working, original);
    console.log(
      `${label}: ${records.length} ${kind.key}${invalid.length ? `, ${invalid.length} invalid lines` : ""}`
    );
    return { sent: 0, left: records.length };
  }

  const left: string[] = [];
  let sent = 0;
  for (let start = 0; start < records.length; start += kind.batchSize) {
    const batch = records.slice(start, start + kind.batchSize);
    let ok = false;
    try {
      const response = await fetchWithRetry(
        `${BACKEND_URL}${kind.endpoint}`,
        {
          method: "POST",
          headers: backendHeaders,
          body: JSON.stringify({ [kind.key]: batch }),
        },
        3,
        retryDelayMs
      );
      ok = response.ok;
      if (!ok) await logFailedResponse(`replay ${batch.length} ${kind.key} of ${label}`, response);
    } catch (err) {
      console.error(`[Crawler] Error replaying ${kind.key} of ${label}:`, err);
    }

    if (ok) sent += batch.length;
    else left.push(...batch.map((record) => JSON.stringify(record)));
  }

  // Refused records go back to the original file (appended, as the server may have
  // started it again), then the working copy is removed
  await appendLines(original, left);
  await appendLines(original + ".invalid", invalid);
  await rm(working);

  console.log(
    `${label}: ${sent} ${kind.key} sent, ${left.length} left${invalid.length ? `, ${invalid.length} invalid lines set aside` : ""}`
  );
  return { sent, left: left.length };
}

export async function main(args = process.argv.slice(2)) {
  const dryRun = args.includes("--dry-run");
  const given = args.filter((arg) => !arg.startsWith("--"));

  const unknown = given.filter((file) => !kindOf(file));
  if (unknown.length > 0) {
    console.error(`Not an undelivered items, parts or traces file: ${unknown.join(", ")}`);
    process.exitCode = 2;
    return;
  }

  const files = given.length > 0 ? given : await listUndelivered();
  if (files.length === 0) {
    console.log(`Nothing to replay in ${path.join(LOG_DIR, "undelivered")}`);
    return;
  }

  let sent = 0;
  let left = 0;
  for (const file of files) {
    try {
      const result = await replayFile(file, dryRun);
      sent += result.sent;
      left += result.left;
    } catch (err) {
      console.error(`[Crawler] Could not replay ${file}:`, err);
      left++;
    }
  }

  if (!dryRun) console.log(`Done: ${sent} records sent, ${left} left.`);
  if (!dryRun && left > 0) process.exitCode = 1;
}

// Run when called as a script, not when imported (tests)
if (require.main === module) void main();
