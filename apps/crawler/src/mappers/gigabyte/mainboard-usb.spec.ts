import { usbItem } from "./mainboard-usb";

describe("Gigabyte mainboard USB item helper", () => {
  it("reads the faster generation from a combined Gen 1/Gen 2 label", () => {
    expect(usbItem("USB 3.2 Gen 1/Gen 2", "")).toBe("3.1");
    expect(usbItem("USB 3.2 Gen1 / Gen2 Type-C", "")).toBe("3.1");
  });

  it("reads explicit USB generations directly", () => {
    expect(usbItem("USB 2.0/1.1", "")).toBe("2.0");
    expect(usbItem("USB 3.2 Gen 1", "")).toBe("3.0");
    expect(usbItem("USB 3.2 Gen 2x2", "")).toBe("3.2");
    expect(usbItem("USB 3.1 Gen 1", "ASMedia ASM1142")).toBe("3.0");
  });

  it.each([
    "USB 3.1 controller",
    "USB3.1 hub",
    "ASMedia ASM1142",
    "Intel Thunderbolt 3 controller",
  ])("resolves a bare USB 3.1 label to 3.1 when the USB cell lists %s", (usbCell) => {
    expect(usbItem("USB 3.1 port", usbCell)).toBe("3.1");
  });

  it("returns undefined for bare USB 3.1 without a 10 Gbps controller or unknown speed", () => {
    expect(usbItem("USB 3.1 port", "Intel Z170 Chipset")).toBeUndefined();
    expect(usbItem("USB Type-C port", "ASMedia ASM1142")).toBeUndefined();
  });
});
