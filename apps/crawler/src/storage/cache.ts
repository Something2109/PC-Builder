import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { CrawlCache } from "../types/interface";

/**
 * High-performance temporary file-based cache to offload heavy web payloads
 * from Node.js RAM to local SSD storage, preventing Out of Memory (OOM) crashes.
 * Supports universal types (objects, strings, arrays, etc.) via automatic serialization.
 */
export class LocalFileCache implements CrawlCache {
  /**
   * Private to this instance, so crawls running in parallel processes never share
   * (or clean up) each other's files.
   */
  private readonly cacheDir: string;
  private created = false;
  private readonly onExit = () => this.cleanupSync();

  constructor() {
    this.cacheDir = path.join(
      os.tmpdir(),
      "pc-builder-crawler-cache",
      `${process.pid}-${randomUUID()}`
    );

    // Remove the directory when the process exits. Signal handling belongs to the entry
    // point: it should exit through process.exit() so that this handler runs.
    process.once("exit", this.onExit);
  }

  private ensureDir(): void {
    if (!this.created) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
      this.created = true;
    }
  }

  private cleanupSync(): void {
    try {
      fs.rmSync(this.cacheDir, { recursive: true, force: true });
    } catch {
      // Ignore errors to guarantee no exit failures
    }
  }

  /** Delete every cached file now instead of at process exit. */
  dispose(): void {
    this.cleanupSync();
    this.created = false;
    process.removeListener("exit", this.onExit);
  }

  private getFilePath(key: string): string {
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(this.cacheDir, `${safeKey}.tmp`);
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    this.ensureDir();
    const filePath = this.getFilePath(key);
    const payload = JSON.stringify({
      type: typeof value,
      data: value,
    });
    await fs.promises.writeFile(filePath, payload, "utf-8");
  }

  async get<T = any>(key: string): Promise<T> {
    const filePath = this.getFilePath(key);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Cache miss for key: ${key}`);
    }
    const raw = await fs.promises.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return parsed.data as T;
  }

  async delete(key: string): Promise<void> {
    const filePath = this.getFilePath(key);
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch {
      // Ignore errors when deleting
    }
  }
}

/**
 * Hybrid cache that keeps small payloads (<50KB) in memory (Map)
 * and falls back to LocalFileCache for large HTML documents.
 */
export class HybridCrawlCache implements CrawlCache {
  private memoryCache = new Map<string, { type: string; data: any }>();
  private fileCache = new LocalFileCache();
  private sizeThreshold = 50 * 1024; // 50 KB

  async set<T = any>(key: string, value: T): Promise<void> {
    // Response bodies are strings: measure them without serializing a copy
    const size = typeof value === "string" ? value.length : (JSON.stringify(value)?.length ?? 0);

    if (size > this.sizeThreshold) {
      await this.fileCache.set(key, value);
    } else {
      this.memoryCache.set(key, { type: typeof value, data: value });
    }
  }

  async get<T = any>(key: string): Promise<T> {
    if (this.memoryCache.has(key)) {
      return this.memoryCache.get(key)!.data as T;
    }
    return await this.fileCache.get<T>(key);
  }

  /** Drop every entry and delete the backing temp directory now. */
  dispose(): void {
    this.memoryCache.clear();
    this.fileCache.dispose();
  }

  async delete(key: string): Promise<void> {
    if (this.memoryCache.has(key)) {
      this.memoryCache.delete(key);
    } else {
      await this.fileCache.delete(key);
    }
  }
}
