import { accessoryController, accessoryInterface, accessoryType } from "./accessory";

describe("accessoryType", () => {
  it.each([
    ["GC-WBAX210 (rev. 1.0)", "Wi-Fi Card"],
    ["GC-CI22M_A (rev. 1.0)", "Wi-Fi Card"],
    ["GC-TPM2.0 SPI V2", "TPM Module"],
    ["VISION 10G LAN Card", "LAN Card"],
    ["GC-TITAN RIDGE (rev. 2.0)", "Thunderbolt Card"],
    ["THUNDERBOLTEX 3-TR", "Thunderbolt Card"],
    ["GC-USB 3.2 GEN2X2", "USB Card"],
    ["GC-USB 3.1 BAY (rev. 1.0)", "Front Panel"],
    ["USB 3.1 FRONT PANEL", "Front Panel"],
    ["Hyper M.2 x16 Gen5 Card", "Storage Adapter"],
    ["AORUS NVLINK™  BRIDGE (3-slot)", "GPU Bridge"],
    ["ROG Herculx EVA-02 Edition", "GPU Holder"],
    ["PCI-E 3.0 x16 Riser Cable", "Riser Cable"],
    ["GP-OP AMP (rev. 1.0)", "Audio"],
    ["GA-8IRXP (rev. 2.x)", undefined],
    ["PRIME H570-PLUS", undefined],
    ["GP-TN90 (rev. 1.0)", undefined],
  ])("%s: %s", (name, type) => {
    expect(accessoryType(name)).toBe(type);
  });
});

it("reads the interface", () => {
  expect(accessoryInterface("PCI Express 3.0 x4")).toBe("PCIe 3.0 x4");
  expect(accessoryInterface("PCI Express x16, compatible with x8 slots")).toBe("PCIe x16");
  expect(accessoryInterface("PCIe 5.0 x16 interface, support ...")).toBe("PCIe 5.0 x16");
  expect(accessoryInterface("TPM header key, LPC bus")).toBe("TPM header key, LPC bus");
  expect(accessoryInterface("NVIDIA SLI Technology, Supports GTX 1080")).toBe("SLI");
  expect(accessoryInterface("1 x 6-pin PCIe power connector")).toBeUndefined();
});

it("reads the chip", () => {
  expect(accessoryController("Infineon SLB9660TT1.2 FW4.40")).toBe("Infineon SLB9660TT1.2");
  expect(accessoryController("Intel® Thunderbolt™ 3 JHL7540 Controller")).toBe(
    "Intel Thunderbolt 3 JHL7540"
  );
  expect(accessoryController()).toBeUndefined();
});
