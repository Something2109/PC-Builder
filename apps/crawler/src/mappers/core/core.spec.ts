import { Infos, Products } from "@pc-builder/shared/part";

import { parseCsv } from "./csv";
import { finalize } from "./finalize";
import { RecordReader, cleanText } from "./reader";
import { mapRecord } from "./run";
import * as Values from "./values";

describe("cleanText", () => {
  it("turns tags into lines and decodes entities", () => {
    expect(cleanText("<ol>\n<li>LGA1700&nbsp;socket <sup>®</sup></li><li>&lt;0.5W</li></ol>")).toBe(
      "LGA1700 socket ®\n<0.5W"
    );
  });

  it("has no value for placeholders", () => {
    expect(cleanText(" N/A ")).toBeUndefined();
    expect(cleanText("<br>")).toBeUndefined();
  });
});

describe("RecordReader", () => {
  it("finds keys despite footnotes, colons and case, and lists the unread ones", () => {
    const record = new RecordReader({
      "Speed{{Footnote.N70720}}": "1",
      "Size : ": "2",
      Other: "3",
    });

    expect(record.text("speed")).toBe("1");
    expect(record.unread()).toEqual(["Size : ", "Other"]);
    expect(record.text("Size")).toBe("2");
    record.ignore(/^oth/i);
    expect(record.unread()).toEqual([]);
  });
});

describe("finalize", () => {
  const basic = { part: Products.MAIN, brand: "MSI", name: "Board", code_name: "Board" };

  it("merges the rows sharing a primary key", () => {
    const slot = { controller: "Chipset", version: 3, width: "x1", count: 1 } as const;
    const { part, issues } = finalize({ ...basic, [Infos.MAIN_PCIE]: [slot, slot] });

    expect(part?.mainboard_pcie).toEqual([{ ...slot, count: 2 }]);
    expect(issues).toEqual([]);
  });

  it("drops and reports invalid attributes and rows without a key", () => {
    const { part, issues } = finalize({
      ...basic,
      [Infos.MAIN_SPEC]: { socket: "AM5", form_factor: "XL" as never },
      [Infos.MAIN_PCIE]: [{ version: 3, count: 1 }],
    });

    expect(part?.mainboard_spec).toEqual({ socket: "AM5" });
    expect(part?.mainboard_pcie).toBeUndefined();
    expect(issues.map(({ field }) => field)).toEqual([
      "mainboard_spec.form_factor",
      "mainboard_pcie",
    ]);
  });

  it("keeps a count as large as its column", () => {
    const count = (table: string, row: object) => {
      const { part } = finalize({
        part: Products.CPU,
        brand: "Intel",
        name: "Xeon",
        code_name: "6990E+",
        [table]: [{ ...row, count: 288 }],
      } as never);
      return (part as any)[table][0].count;
    };
    expect(count(Infos.CPU_CORES, { name: "Efficient-core" })).toBe(288);
    expect(count(Infos.PSU_CONNECTOR, { type: "SATA" })).toBeUndefined();
  });

  it("refuses a part without a code name", () => {
    expect(finalize({ ...basic, code_name: undefined }).part).toBeNull();
  });

  it("leaves the invisible characters out of the names", () => {
    const { part } = finalize({
      ...basic,
      name: "RTX\u00AD\u00AD™ 4060",
      code_name: "100-1E\u200B",
    });
    expect(part).toMatchObject({ name: "MSI RTX 4060", code_name: "100-1E" });
  });
});

describe("mapRecord", () => {
  it("fills in the product and the brand", () => {
    const { parts } = mapRecord(
      "MSI",
      {
        file: "",
        product: Products.PSU,
        map: (record) => ({ name: record.text("Model"), code_name: record.text("Model") }),
      },
      { Model: " MAG A650 " }
    );

    expect(parts).toEqual([
      { part: "psu", brand: "MSI", name: "MSI MAG A650", code_name: "MAG A650" },
    ]);
  });
});

describe("values", () => {
  it("reads quantities with their unit", () => {
    expect(Values.number("Up to 13,600 MB/s")).toBe(13600);
    expect(Values.number("8 pin, 750 W", /W/)).toBe(750);
    expect(Values.gigahertz("4.70 GHz / 2610 MHz")).toEqual([4.7, 2.61]);
    expect(Values.dataRates("21 Gbps")).toEqual([21000]);
    expect(Values.driveCapacity("1000GB")).toBe(1024);
    expect(Values.driveCapacity("1TB")).toBe(1024);
    expect(Values.driveCapacity("500GB")).toBe(500);
    expect(Values.megabytes("384 MB")).toEqual([384]);
  });

  it("reads dimensions in mm", () => {
    expect(Values.dimensions("Dimensions : 277 x 119 x 27mm")).toEqual([277, 119, 27]);
    expect(Values.dimensions("27.7 x 12.0 x 2.7cm")).toEqual([277, 120, 27]);
    expect(Values.dimensions("300 x 120 x 50 mm\n11.81 x 4.72 x 1.97 inch")).toEqual([
      300, 120, 50,
    ]);
    expect(Values.dimensions("L=336 x W=140 x H=62 mm")).toEqual([336, 140, 62]);
    expect(Values.dimensions("no size")).toEqual([]);
  });

  it("reads dates", () => {
    expect(Values.launchDate("Q3'22")?.toISOString()).toBe("2022-07-01T00:00:00.000Z");
    expect(Values.launchDate("Q1'99")?.toISOString()).toBe("1999-01-01T00:00:00.000Z");
    expect(Values.launchDate("12/13/2022")?.toISOString()).toBe("2022-12-13T00:00:00.000Z");
  });

  it("writes sockets one way", () => {
    expect(Values.socket("FCLGA1700")).toBe("LGA1700");
    expect(Values.socket("FCLGA2011-3")).toBe("LGA2011-3");
    expect(Values.socket("LGA 2011-v3")).toBe("LGA2011-3");
    expect(Values.coolerSockets("Intel 2011, 1700")).toEqual(["LGA2011", "LGA2011-3", "LGA1700"]);
    expect(Values.usbGeneration("USB 3.0 x2")).toBe("3.0");
    expect(Values.usbGeneration("USB 2 x 2.0")).toBeUndefined();
    expect(Values.usbGeneration("USB 3.2 Gen-2 Type-C")).toBe("3.1");
    expect(Values.socket("PLGA775")).toBe("LGA775");
    expect(Values.socket("AMD Socket AM5")).toBe("AM5");
    expect(Values.socket("AM3+")).toBe("AM3+");
    expect(Values.socket("Socket sTRX4")).toBe("sTRX4");
    expect(Values.socket("sTR5")).toBe("sTR5");
    expect(Values.coolerSockets("Intel: LGA 1851, 1700, 115x AMD: AM5,AM4")).toEqual([
      "LGA1851",
      "LGA1700",
      "LGA1150",
      "LGA1151",
      "LGA1155",
      "LGA1156",
      "AM5",
      "AM4",
    ]);
  });

  it("reads enumerated names", () => {
    expect(Values.mainboardFormFactors("Mini ITX / Micro-ATX / ATX / E-ATX")).toEqual([
      "Mini-ITX",
      "microATX",
      "ATX",
      "EATX",
    ]);
    expect(Values.efficiency("80 PLUS Gold (up to 92%)")).toBe("80 PLUS Gold");
    expect(Values.efficiency("80Plus")).toBe("80 Plus");
    expect(Values.graphicMemoryType("16GB GDDR6X")).toBe("GDDR6X");
    expect(Values.memoryType("DDR5 UDIMM")).toBe("DDR5");
    expect(Values.memoryType("LPDDR5")).toBe("LPDDR5");
    expect(Values.memoryType("LPDDR4x-4267")).toBe("LPDDR4X");
    expect(Values.memoryType("4x DDR4 x16")).toBe("DDR4");
    expect(Values.graphicMemoryType("2GB DDR3")).toBe("DDR3");
    expect(Values.graphicMemoryType("High Bandwidth Memory (HBM)")).toBe("HBM");
    expect(Values.graphicMemoryType("HBM2e")).toBe("HBM2E");
    expect(Values.graphicMemoryType("LPDDR3")).toBeUndefined();
    expect(Values.graphicMemoryType("DDR 16Mx16")).toBe("DDR SGRAM");
    expect(Values.graphicMemoryType("4GB DDR4")).toBe("DDR4");
    expect(Values.hdmi("2.1b")).toBe("HDMI 2.1b Type A, Standard");
    expect(Values.displayPort("1.4a")).toBe("DisplayPort 1.4a");
  });

  it.each([
    ["1.0", ["USB 1.1", "USB1.0"]],
    ["2.0", ["USB 2.0/1.1 ports", "USB2.0", "USB 2 Type-A"]],
    [
      "3.0",
      [
        "USB 3.0",
        "USB3.0 Gen1",
        "USB 3.1 Gen 1",
        "USB 3.2 Gen1 port",
        "USB 5Gbps",
        "USB 3.2 Gen 1 (up to 5Gbps)",
        "USB 3",
      ],
    ],
    [
      "3.1",
      [
        "USB 3.1 Gen 2",
        "USB 3.2 Gen2",
        "SuperSpeed USB 10Gbps",
        "USB 3.2 Gen 1x2",
        "USB 3.1 (10 Gb/s)",
      ],
    ],
    ["3.2", ["USB 3.2 Gen 2x2", "USB3.2 Gen2x2 20Gbps", "USB 20Gbps Type-C"]],
    ["4", ["USB4", "USB 4.0", "USB4® (40Gbps)", "USB 40Gbps"]],
    [undefined, ["USB 3.1", "USB 3.2 Type-C", "USB 3.2 Gen 2 5Gbps", "USB", "no port"]],
  ])("saves USB %s for its many names", (generation, names) => {
    expect(names.map(Values.usbGeneration)).toEqual(names.map(() => generation));
  });

  it("writes the names of the brands one way", () => {
    expect(
      ["2.5GbE", "2500 Mbps", "Intel 2.5Gb Ethernet", "10/100/1000/2500"].map(Values.ethernetSpeed)
    ).toEqual(Array(4).fill("2.5G"));
    expect(["Gigabit LAN", "10/100/1000 Mbit"].map(Values.ethernetSpeed)).toEqual(["1G", "1G"]);
    expect(Values.ethernetSpeed("10-Gigabit")).toBe("10G");
    expect(Values.ethernetSpeed("10/100 Mbit")).toBe("10/100");
    expect(["Intel® Z790 Express Chipset", "AMD X870E", "B650"].map(Values.chipset)).toEqual([
      "Z790",
      "X870E",
      "B650",
    ]);
    expect(["SODIMM", "SO-DIMM", "UDIMM"].map(Values.ramFormFactor)).toEqual([
      "SO-DIMM",
      "SO-DIMM",
      "DIMM",
    ]);
    expect(["ATX Mid Tower", "Full-Tower", "Cube"].map(Values.caseFormFactor)).toEqual([
      "Mid-Tower",
      "Full-Tower",
      undefined,
    ]);
    expect(["Yes (full modular)", "Semi", "Non Modular", "Yes"].map(Values.modular)).toEqual([
      "Full-Modular",
      "Semi-Modular",
      "Non-Modular",
      undefined,
    ]);
    expect(
      ["Hydro Dynamic Bearing", "FDB", "Double Ball Bearing", "Magnetic"].map(Values.bearing)
    ).toEqual(["Fluid dynamic", "Fluid dynamic", "Ball", undefined]);
    expect(
      ["HYDRAULIC Bearing", "Hydro Bearing", "Liquid state bearing", "30 dB(A)"].map(Values.bearing)
    ).toEqual(["Hydraulic", "Hydraulic", "Hydraulic", undefined]);
    expect(["Aluminum", "Copper", "Nickel plated copper"].map(Values.metal)).toEqual([
      "Alluminium",
      "Copper",
      "Nickel-Plated Copper",
    ]);
  });
});

describe("parseCsv", () => {
  it("reads quoted cells", () => {
    expect(parseCsv('\ufeff"Name","Note"\r\n"MI300X","a, ""b""\nc"\r\n')).toEqual([
      { Name: "MI300X", Note: 'a, "b"\nc' },
    ]);
  });
});

describe("names of the parts", () => {
  it("have no trademark marks", () => {
    const { part } = finalize({
      part: Products.GRAPHIC_CARD,
      name: "GeForce RTX™ 4070  SUPER",
      code_name: "Radeon™ RX",
      url: "https://example.com/a(TM)",
    });
    expect(part).toMatchObject({
      name: "GeForce RTX 4070 SUPER",
      code_name: "Radeon RX",
      url: "https://example.com/a(TM)",
    });
  });
});

describe("addresses", () => {
  it("drops an address without a host", () => {
    const { part, issues } = finalize({
      part: Products.MAIN,
      name: "Board",
      code_name: "Board",
      url: "https://www.gigabyte.com/Motherboard/Board",
      image_url: "https:/png/300",
    });
    expect(part?.url).toBe("https://www.gigabyte.com/Motherboard/Board");
    expect(part?.image_url).toBeUndefined();
    expect(issues).toEqual([
      { field: "part.image_url", reason: "invalid address", value: "https:/png/300" },
    ]);
  });
});
