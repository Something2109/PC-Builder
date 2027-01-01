import { chipsetPcieVersion, FROM_CHIPSET } from "./pcie";

describe("chipsetPcieVersion", () => {
  it("exports the issue reason string", () => {
    expect(FROM_CHIPSET).toBe("version not stated: the one of the chipset");
  });

  it("returns PCIe 1 for first-generation chipsets", () => {
    expect(chipsetPcieVersion("945", 16)).toBe(1);
    expect(chipsetPcieVersion("945", 1)).toBe(1);
    expect(chipsetPcieVersion("nForce 570", 16)).toBe(1);
    expect(chipsetPcieVersion("K8T890", 4)).toBe(1);
  });

  it("distinguishes graphics lanes (>=8) from other lanes on split chipsets", () => {
    expect(chipsetPcieVersion("P45", 16)).toBe(2);
    expect(chipsetPcieVersion("P45", 1)).toBe(1);
    expect(chipsetPcieVersion("X58", 8)).toBe(2);
    expect(chipsetPcieVersion("X58", 4)).toBe(1);
    expect(chipsetPcieVersion("H61", 16)).toBe(2);
    expect(chipsetPcieVersion("H61", 1)).toBe(2);
  });

  it("handles PCIe 3 chipsets including ones specifying only chipset lanes", () => {
    expect(chipsetPcieVersion("Z77", 16)).toBe(3);
    expect(chipsetPcieVersion("Z77", 4)).toBe(2);
    expect(chipsetPcieVersion("B350", 16)).toBe(3);
    expect(chipsetPcieVersion("B350", 1)).toBe(2);
    expect(chipsetPcieVersion("Z390", 16)).toBe(3);
    expect(chipsetPcieVersion("Z390", 4)).toBe(3);
    expect(chipsetPcieVersion("B550", 16)).toBeUndefined();
    expect(chipsetPcieVersion("B550", 4)).toBe(3);
  });

  it("infers PCIe 2 for supported SoC processors without a chipset", () => {
    expect(chipsetPcieVersion(undefined, 1, "Intel Celeron J1900")).toBe(2);
    expect(chipsetPcieVersion(undefined, 1, "Intel Pentium N3700")).toBe(2);
    expect(chipsetPcieVersion(undefined, 1, "Intel Core i5-12400")).toBeUndefined();
  });

  it("returns undefined for unknown chipsets", () => {
    expect(chipsetPcieVersion("Z999", 16)).toBeUndefined();
  });
});
