import { readTitle } from "./title";

describe("Lexar readTitle", () => {
  it("cleans an explicit product name", () => {
    expect(readTitle("Lexar NM800PRO Gen 4x4")).toBe("NM800 PRO Gen4x4");
    expect(readTitle("Lexar Ares DDR5")).toBe("Ares DDR5");
  });

  it("derives the title from a legacy product URL slug when name is absent", () => {
    expect(
      readTitle(
        undefined,
        "https://www.lexar.com/product/lexar-nm710-m-2-2280-pcie-gen4x4-nvme-ssd/"
      )
    ).toBe("NM710 M.2 2280 PCIe Gen4x4 NVMe SSD");
    expect(
      readTitle(undefined, "https://www.lexar.com/product/lexar-nm800pro-with-heatsink-2")
    ).toBe("NM800 PRO with Heatsink");
    expect(
      readTitle(undefined, "https://www.lexar.com/product/lexar-ns100-sata-6gb-s-pcie-4-0-ssd")
    ).toBe("NS100 SATA 6Gb/s PCIe 4.0 SSD");
  });

  it("returns undefined when neither name nor matching URL is provided", () => {
    expect(readTitle()).toBeUndefined();
    expect(readTitle(undefined, "https://www.lexar.com/other/path")).toBeUndefined();
  });
});
