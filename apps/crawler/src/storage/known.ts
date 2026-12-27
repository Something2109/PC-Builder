import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * One address for each page: without the fragment, the last slash and the `-EOL` G.Skill adds
 * when a product is discontinued.
 */
function toKey(address: string | URL): string {
  const url = new URL(address);
  return url.origin + url.pathname.replace(/\/+$/, "").replace(/-EOL$/, "") + url.search;
}

/** The addresses of the products crawled before, so that their pages are not requested again. */
export class KnownProducts {
  private readonly keys = new Set<string>();

  constructor(addresses: Iterable<string> = []) {
    for (const address of addresses) {
      if (URL.canParse(address)) this.keys.add(toKey(address));
    }
  }

  get size(): number {
    return this.keys.size;
  }

  has(address: string | URL): boolean {
    return this.keys.has(toKey(address));
  }

  /**
   * Read the `url` of every record in the crawled files (.json, .jsonl) or folders.
   * @throws When a path does not exist, as everything would be crawled again.
   */
  static read(paths: string[]): KnownProducts {
    const addresses: string[] = [];
    const add = (record: { url?: unknown } | null) => {
      if (typeof record?.url === "string") addresses.push(record.url);
    };

    const files = paths.flatMap((item) =>
      statSync(item).isDirectory()
        ? readdirSync(item, { recursive: true }).map((file) => path.join(item, String(file)))
        : [item]
    );
    for (const file of files) {
      if (file.endsWith(".json")) {
        const content: unknown = JSON.parse(readFileSync(file, "utf8"));
        if (Array.isArray(content)) content.forEach(add);
      } else if (file.endsWith(".jsonl")) {
        for (const line of readFileSync(file, "utf8").split("\n")) {
          try {
            if (line.trim()) add(JSON.parse(line));
          } catch {
            // The last line of a crawl which was stopped: its product is crawled again
          }
        }
      }
    }
    return new KnownProducts(addresses);
  }
}
