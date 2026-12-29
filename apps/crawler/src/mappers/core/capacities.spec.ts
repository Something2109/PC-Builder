import { readCapacities, readEndurance, readSpeeds, splitByCapacity } from "./capacities";

describe("core capacity helpers", () => {
  describe("readCapacities", () => {
    it("parses GB and TB capacities and strips footnote tokens", () => {
      expect(readCapacities("500GB, 1024GB, 4TB{{Footnote.N73751}}")).toEqual([
        { label: "500GB", name: "500GB", gigabytes: 500 },
        { label: "1024GB", name: "1TB", gigabytes: 1024 },
        { label: "4TB", name: "4TB", gigabytes: 4096 },
      ]);
      expect(readCapacities(undefined)).toEqual([]);
    });
  });

  describe("splitByCapacity", () => {
    const caps = readCapacities("512GB, 1024GB, 2TB, 4TB");

    it("returns an empty map when text is missing", () => {
      expect(splitByCapacity(undefined, caps)).toEqual(new Map());
    });

    it("applies unlabeled text to every capacity", () => {
      const result = splitByCapacity("Up to 500TBW", caps);
      expect(Object.fromEntries(result)).toEqual({
        "512GB": "Up to 500TBW",
        "1024GB": "Up to 500TBW",
        "2TB": "Up to 500TBW",
        "4TB": "Up to 500TBW",
      });
    });

    it("splits concatenated labels and capacity ranges", () => {
      const glued = splitByCapacity("512GB – 400TBW1024GB – 800TBW", caps);
      expect(Object.fromEntries(glued)).toEqual({
        "512GB": "400TBW",
        "1024GB": "800TBW",
      });

      const ranged = splitByCapacity("2TB - 4TB – 6,000MB/s", caps);
      expect(Object.fromEntries(ranged)).toEqual({
        "2TB": "6,000MB/s",
        "4TB": "6,000MB/s",
      });
    });
  });

  describe("readSpeeds", () => {
    it("parses slash pairs, speed-before-direction and direction-before-speed formats", () => {
      expect(readSpeeds("7,000/3,900MB/s")).toEqual({ read_speed: 7000, write_speed: 3900 });
      expect(readSpeeds("7000MBs/3900MB/s")).toEqual({ read_speed: 7000, write_speed: 3900 });
      expect(readSpeeds("500MB/s Read and 350MB/s Write")).toEqual({
        read_speed: 500,
        write_speed: 350,
      });
      expect(readSpeeds("read up to 5000MB/s, write up to 2600MB/s")).toEqual({
        read_speed: 5000,
        write_speed: 2600,
      });
      expect(readSpeeds()).toEqual({ read_speed: undefined, write_speed: undefined });
    });
  });

  describe("readEndurance", () => {
    it("parses TB and converts PB using decimal 1000", () => {
      expect(readEndurance("300TBW")).toBe(300);
      expect(readEndurance("80TB")).toBe(80);
      expect(readEndurance("1.6PBW")).toBe(1600);
      expect(readEndurance(undefined)).toBeUndefined();
    });
  });
});
