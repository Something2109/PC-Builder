import { MapContext } from "../core/types";
import { memoryItems, memoryRows } from "./memory";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Intel memory mapper helpers", () => {
  describe("memoryItems", () => {
    it("splits multiple memory generations with their own speeds", () => {
      expect(memoryItems("Up to DDR5 4800 MT/s Up to DDR4 3200 MT/s")).toEqual([
        {
          type: "DDR5",
          speeds: [4800],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
        {
          type: "DDR4",
          speeds: [3200],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
      ]);
      expect(memoryItems("DDR4-2400 | LPDDR3-2133")).toEqual([
        {
          type: "DDR4",
          speeds: [2400],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
        {
          type: "LPDDR3",
          speeds: [2133],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
      ]);
    });

    it("shares trailing speeds across slash-joined types and expands LPDDR5/x", () => {
      expect(memoryItems("DDR3/DDR3L 1333/1600")).toEqual([
        {
          type: "DDR3",
          speeds: [1333, 1600],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
        {
          type: "DDR3",
          speeds: [1333, 1600],
          channels: undefined,
          width: undefined,
          capacity: undefined,
        },
      ]);
      expect(memoryItems("4x32 LPDDR5/x Max Speed 6400 Max 64 GB")).toEqual([
        { type: "LPDDR5", speeds: [6400], channels: 4, width: 32, capacity: 64 },
        { type: "LPDDR5x", speeds: [6400], channels: 4, width: 32, capacity: 64 },
      ]);
    });
  });

  describe("memoryRows", () => {
    it("infers generation 3 for bare DDR/LPDDR with 1333-1600 MT/s speeds and reports an issue", () => {
      const { context, issues } = makeContext();
      expect(memoryRows("DDR 1333", { channels: 2 }, context)).toEqual([
        { type: "DDR3", speed: 1333, channel_count: 2, capacity: undefined },
      ]);
      expect(issues).toEqual([
        {
          field: "cpu_memory.type",
          reason: "generation not stated: the one of the speed",
          value: "DDR 1333",
        },
      ]);
    });

    it("assigns capacity to the newest type and bandwidth to the matching calculation", () => {
      const { context, issues } = makeContext();
      expect(
        memoryRows(
          "Up to DDR5 4800 MT/s Up to DDR4 3200 MT/s",
          { capacity: 128, channels: 2, bandwidth: 76.8 },
          context
        )
      ).toEqual([
        { type: "DDR5", speed: 4800, channel_count: 2, capacity: 128, bandwidth: 76.8 },
        { type: "DDR4", speed: 3200, channel_count: 2, capacity: undefined },
      ]);
      expect(issues).toEqual([]);
    });

    it("reports unknown bandwidth mapping, missing type and unknown memory generation", () => {
      const bw = makeContext();
      memoryRows(
        "Up to DDR5 4800 MT/s Up to DDR4 3200 MT/s",
        { channels: 2, bandwidth: 99 },
        bw.context
      );
      expect(bw.issues).toEqual([
        {
          field: "cpu_memory.bandwidth",
          reason: "unknown memory type of the bandwidth",
          value: 99,
        },
      ]);

      const empty = makeContext();
      expect(memoryRows(undefined, { channels: 2 }, empty.context)).toEqual([]);
      expect(empty.issues).toEqual([
        { field: "cpu_memory.type", reason: "memory without type", value: "channels 2" },
      ]);

      const unknown = makeContext();
      expect(memoryRows("LPDDR 2133", {}, unknown.context)).toEqual([]);
      expect(unknown.issues).toEqual([
        {
          field: "cpu_memory.type",
          reason: "memory type without generation",
          value: "LPDDR, speed 2133",
        },
      ]);
    });
  });
});
