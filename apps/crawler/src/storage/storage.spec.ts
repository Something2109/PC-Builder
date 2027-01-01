import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { Products } from "../types/Enum";
import { CrawlStorageAdapter } from "../types/interface";
import { isCrawlStorageAdapter, LocalFileStorageAdapter, StreamStorageWriter } from "./storage";

describe("storage", () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(os.tmpdir(), "pc-builder-storage-"));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe("LocalFileStorageAdapter", () => {
    it("writes JSONL records under the normalized domain directory and auto-initializes", async () => {
      const adapter = new LocalFileStorageAdapter<{ name: string }>(tempDir);

      await adapter.write("https://www.anphatpc.com.vn", Products.CPU, [
        { name: "Ryzen 5 7600" },
        { name: "Core i5-14600K" },
      ]);
      await adapter.finalize("https://www.anphatpc.com.vn", Products.CPU);

      const content = readFileSync(path.join(tempDir, "anphatpc", `${Products.CPU}.jsonl`), "utf8");
      expect(
        content
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line))
      ).toEqual([{ name: "Ryzen 5 7600" }, { name: "Core i5-14600K" }]);
    });

    it("applies a custom transform function and safely finalizes uninitialized keys", async () => {
      const adapter = new LocalFileStorageAdapter<string>(tempDir, (item) => item.toUpperCase());

      await adapter.initialize("https://www.msi.com", Products.MAIN);
      await adapter.write("https://www.msi.com", Products.MAIN, ["b650", "z790"]);
      await adapter.finalize("https://www.msi.com", Products.MAIN);
      await expect(adapter.finalize("https://www.msi.com", Products.GPU)).resolves.toBeUndefined();

      const content = readFileSync(path.join(tempDir, "msi", `${Products.MAIN}.jsonl`), "utf8");
      expect(content).toBe("B650\nZ790\n");
    });
  });

  describe("StreamStorageWriter", () => {
    it("writes chunk items arrays and single chunks with default domain/product", async () => {
      const calls: { domain: string; product: Products; items: unknown[] }[] = [];
      const adapter: CrawlStorageAdapter = {
        initialize: jest.fn(),
        write: jest.fn(async (domain, product, items) => {
          calls.push({ domain, product, items });
        }),
        finalize: jest.fn(),
      };
      const writer = new StreamStorageWriter(adapter);

      await new Promise<void>((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
        writer.write({ domain: "hacom", product: Products.CPU, items: [{ a: 1 }, { a: 2 }] });
        writer.write({ raw: "single" });
        writer.write({ error: new Error("skip me") });
        writer.end();
      });

      expect(calls).toEqual([
        { domain: "hacom", product: Products.CPU, items: [{ a: 1 }, { a: 2 }] },
        { domain: "default", product: "result", items: [{ raw: "single" }] },
      ]);
    });

    it("emits an error when the adapter write rejects", async () => {
      const adapter: CrawlStorageAdapter = {
        initialize: jest.fn(),
        write: jest.fn(async () => {
          throw new Error("disk full");
        }),
        finalize: jest.fn(),
      };
      const writer = new StreamStorageWriter(adapter);

      await expect(
        new Promise<void>((resolve, reject) => {
          writer.on("finish", resolve);
          writer.on("error", reject);
          writer.write({ domain: "hacom", product: Products.CPU, items: [1] });
          writer.end();
        })
      ).rejects.toThrow("disk full");
    });
  });

  it("re-exports isCrawlStorageAdapter", () => {
    expect(
      isCrawlStorageAdapter({
        initialize: () => {},
        write: () => {},
        finalize: () => {},
      })
    ).toBe(true);
    expect(isCrawlStorageAdapter({})).toBe(false);
  });
});
