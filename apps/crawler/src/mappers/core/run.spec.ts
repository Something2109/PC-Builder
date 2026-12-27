import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { presentSources } from "./run";
import { MapperSource } from "./types";

it("leaves out the products which were not crawled", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "crawler-sources-"));
  writeFileSync(path.join(dir, "cpu.json"), "[]");
  const sources = [{ file: "cpu.json" }, { file: "gpu.json" }] as MapperSource[];

  expect(presentSources(sources, dir)).toEqual([sources[0]]);
  rmSync(dir, { recursive: true });
});
