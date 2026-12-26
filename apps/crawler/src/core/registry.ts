import { normalizeDomain, Products, ScraperType } from "@pc-builder/shared";
import fs from "node:fs";
import path from "node:path";

import { APIWebsiteInfo, isAPIWebsiteInfo } from "../types/interface";

/** A scraper config found in the crawlers directory. */
export type ScraperEntry = {
  /** File name without extension, used as the scraper's name in the API. */
  name: string;
  domain: string;
  type: ScraperType;
  /** Absolute path of the config module, passed to the crawl child process. */
  path: string;
  supportedProducts: Products[];
  config: APIWebsiteInfo<unknown, unknown>;
};

/** Sub-directories of the crawlers directory, and the scraper type of each. */
const SCRAPER_DIRS: Record<string, ScraperType> = {
  sellers: ScraperType.SELLERS,
  parts: ScraperType.PARTS,
};

/** The products a config has a page for, when it does not list them itself. */
const productsWithPage = (config: APIWebsiteInfo<unknown, unknown>) =>
  Object.values(Products).filter((product) => config.path?.(product, 1));

/**
 * The single place that discovers scraper configs, used by the HTTP server (by name) and by
 * the crawl stream (by host, when no config is given).
 */
export class ScraperRegistry {
  private static crawlersDir = path.join(__dirname, "../crawlers");
  private static entries?: ScraperEntry[];

  /**
   * Every valid scraper config in `crawlers/sellers` and `crawlers/parts`. Loaded once:
   * modules are cached by `require` anyway, so a rescan would not pick up edits.
   */
  static list(): ScraperEntry[] {
    if (this.entries) return this.entries;

    const entries: ScraperEntry[] = [];
    for (const [dir, type] of Object.entries(SCRAPER_DIRS)) {
      const dirPath = path.join(this.crawlersDir, dir);
      if (!fs.existsSync(dirPath)) continue;

      for (const file of fs.readdirSync(dirPath)) {
        // Support both ts (dev) and js (production dist) files
        if (!/\.(ts|js)$/.test(file) || file.endsWith(".d.ts")) continue;

        const filePath = path.join(dirPath, file);
        try {
          const config = require(filePath).default;
          if (!isAPIWebsiteInfo(config)) {
            console.error(`[ScraperRegistry] ${filePath} does not export a valid scraper config`);
            continue;
          }
          entries.push({
            name: path.basename(file, path.extname(file)),
            domain: config.domain,
            type,
            path: filePath,
            supportedProducts: config.supportedProducts ?? productsWithPage(config),
            config,
          });
        } catch (err) {
          console.error(`[ScraperRegistry] Failed to load scraper config ${filePath}:`, err);
        }
      }
    }

    this.entries = entries;
    return entries;
  }

  /** Find a scraper by its name (file name without extension). */
  static findByName(name: string): ScraperEntry | undefined {
    return this.list().find((entry) => entry.name === name);
  }

  /**
   * Find the scraper for a host or URL, matching either its file name or its domain.
   * @throws When no scraper matches.
   */
  static async getScraper(domain: string): Promise<APIWebsiteInfo<unknown, unknown>> {
    const key = normalizeDomain(domain);
    const entry = this.list().find(
      (candidate) => candidate.name === key || normalizeDomain(candidate.domain) === key
    );

    if (!entry) {
      throw new Error(
        `Scraper configuration for '${domain}' (key: ${key}) not found in crawlers directory`
      );
    }
    return entry.config;
  }
}
