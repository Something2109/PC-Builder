import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { KnownProducts } from "./known";

describe("the products crawled before", () => {
  let dir: string;
  beforeEach(() => (dir = mkdtempSync(path.join(os.tmpdir(), "known-"))));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("are read from the lists and the lines of a folder", () => {
    mkdirSync(path.join(dir, "cpu"));
    writeFileSync(path.join(dir, "ram.json"), JSON.stringify([{ url: "https://a.example/1" }]));
    writeFileSync(
      path.join(dir, "cpu", "result.jsonl"),
      '{"url":"https://a.example/2/"}\n{"Model":"no address"}\n'
    );
    const known = KnownProducts.read([dir]);
    expect(known.size).toBe(2);
    expect(known.has("https://a.example/1")).toBe(true);
    // The same page
    expect(known.has(new URL("https://a.example/2#tags=a"))).toBe(true);
    expect(known.has("https://a.example/3")).toBe(false);
  });

  it("are the same after G.Skill marks them as discontinued", () => {
    const known = new KnownProducts(["https://a.example/9/PS750G"]);
    expect(known.has("https://a.example/9/PS750G-EOL")).toBe(true);
  });

  it("skips the line a stopped crawl did not finish", () => {
    writeFileSync(path.join(dir, "a.jsonl"), '{"url":"https://a.example/1"}\n{"url":"https://a.ex');
    expect(KnownProducts.read([dir]).size).toBe(1);
  });

  it("does not crawl everything because of a wrong path", () => {
    expect(() => KnownProducts.read([path.join(dir, "missing")])).toThrow("missing");
  });
});
