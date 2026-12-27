import { randomUUID } from "node:crypto";

import { BACKEND_URL, backendHeaders, fetchWithRetry } from "./backend-client";
import { appendJsonLines } from "./telemetry/log-files";

/**
 * Write the pages of the parts saved in the database to a file, for the `--known` of a crawl.
 * It is in the log folder, so it is deleted with the old logs.
 * @returns The path of the file.
 * @throws When the backend does not answer, as every page would be crawled again.
 */
export async function saveKnownParts(): Promise<string> {
  const response = await fetchWithRetry(`${BACKEND_URL}/crawler/known`, {
    headers: backendHeaders,
  });
  if (!response.ok) {
    throw new Error(`The backend did not give the saved products: status ${response.status}`);
  }

  const urls = (await response.json()) as string[];
  return appendJsonLines(
    `known/${randomUUID()}.jsonl`,
    urls.map((url) => ({ url }))
  );
}
