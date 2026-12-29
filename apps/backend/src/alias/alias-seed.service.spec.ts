import { Logger } from "@nestjs/common";
import { SELF_ATTRIBUTE } from "@pc-builder/shared/part";
import defaultAliases from "@pc-builder/shared/part/mapper/aliases.json";
import { normalizeKey } from "@pc-builder/shared/part/mapper/utils";

import AliasEntry from "@/models/alias/AliasEntry.entity";

import { AliasSeedService } from "./alias-seed.service";

type SeedRow = {
  product: string;
  info: string;
  attribute: string;
  alias: string;
  source: string;
  frequency: number;
  confidence: number;
};

describe("AliasSeedService", () => {
  const aliasModel = {
    count: jest.fn(),
    bulkCreate: jest.fn(),
  };
  let service: AliasSeedService;

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Logger.prototype, "log").mockImplementation();
    service = new AliasSeedService(aliasModel as unknown as typeof AliasEntry);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("skips seeding when the alias table already has rows", async () => {
    aliasModel.count.mockResolvedValue(42);

    await service.seedIfNeeded();

    expect(aliasModel.bulkCreate).not.toHaveBeenCalled();
  });

  it("seeds deduplicated, normalized entries from aliases.json in chunks of at most 100", async () => {
    aliasModel.count.mockResolvedValue(0);
    aliasModel.bulkCreate.mockResolvedValue([]);

    await service.seedIfNeeded();

    const chunks = aliasModel.bulkCreate.mock.calls.map(([chunk]) => chunk as SeedRow[]);
    expect(chunks.length).toBeGreaterThan(0);
    for (const chunk of chunks.slice(0, -1)) {
      expect(chunk).toHaveLength(100);
    }
    expect(chunks[chunks.length - 1].length).toBeGreaterThan(0);
    expect(chunks[chunks.length - 1].length).toBeLessThanOrEqual(100);

    const allRows = chunks.flat();
    const keys = allRows.map(
      (row) => `${row.product}::${row.info}::${row.attribute}::${row.alias}`
    );
    expect(new Set(keys).size).toBe(allRows.length);

    for (const row of allRows) {
      expect(row.alias.length).toBeGreaterThan(0);
      expect(row.source).toBe("seed");
      expect(row.frequency).toBe(1);
      expect(row.confidence).toBe(1.0);
    }

    // Basic section uses empty info and includes self-alias and configured aliases
    expect(allRows).toContainEqual({
      product: "basic",
      info: "",
      attribute: "product_name",
      alias: normalizeKey("product_name"),
      source: "seed",
      frequency: 1,
      confidence: 1.0,
    });
    expect(allRows).toContainEqual({
      product: "basic",
      info: "",
      attribute: "code_name",
      alias: "mpn",
      source: "seed",
      frequency: 1,
      confidence: 1.0,
    });

    // Product SELF_ATTRIBUTE maps to the normalized info name
    const cpuSpecSelf = defaultAliases.cpu.cpu_spec[SELF_ATTRIBUTE];
    expect(cpuSpecSelf).toBeDefined();
    expect(allRows).toContainEqual({
      product: "cpu",
      info: "cpu_spec",
      attribute: SELF_ATTRIBUTE,
      alias: normalizeKey("cpu_spec"),
      source: "seed",
      frequency: 1,
      confidence: 1.0,
    });

    // Regular product attribute includes both self-alias and alias list entries
    expect(allRows).toContainEqual({
      product: "cpu",
      info: "cpu_spec",
      attribute: "total_cores",
      alias: "corecount",
      source: "seed",
      frequency: 1,
      confidence: 1.0,
    });
  });
});
