import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import RAM from "./ram";
import SSD from "./ssd";

const map = (source: MapperSource, raw: Record<string, unknown>) =>
  mapRecord("Kingston", source, raw);

/** Code name, endurance and speeds of each part. */
const drives = (raw: Record<string, unknown>) =>
  map(SSD, raw).parts.map(({ code_name, ssd_spec, storage_performance }) => [
    code_name,
    ssd_spec?.tbw,
    storage_performance?.read_speed,
    storage_performance?.write_speed,
  ]);

describe("Kingston SSD", () => {
  it("makes a part of each capacity, in both versions, with its own values", () => {
    const raw = {
      url: "https://www.kingston.com/en/ssd/gaming/kingston-fury-renegade-nvme-m2-ssd",
      Model: "Kingston FURY Renegade PCIe 4.0 NVMe M.2 SSD For Gamers, Enthusiasts\n",
      "Form Factor": "M.2 2280",
      Interface: "PCIe 4.0 x4 NVMe",
      "Capacities{{Footnote.N37130}}": "500GB, 1TB",
      NAND: "3D TLC",
      "Sequential Read/Write{{Footnote.N64559}}": "500GB – 7,300/3,900MB/s1TB – 7,300/6,000MB/s",
      "Total Bytes Written (TBW){{Footnote.N52588}}": "500GB – 500TBW1TB – 1.0PBW ",
      Dimensions: "Heat spreader:80mm x 22mm x 2.21mm (500GB-1TB)Heatsink:80mm x 23.67mm x 10.5mm",
    };
    expect(map(SSD, raw).issues).toEqual([]);
    expect(map(SSD, raw).unread).toEqual([]);
    expect(map(SSD, raw).parts[2]).toEqual({
      part: "ssd",
      brand: "Kingston",
      name: "Kingston FURY Renegade PCIe 4.0 NVMe M.2 SSD 1TB",
      code_name: "FURY Renegade 1TB",
      url: raw.url,
      ssd_spec: {
        memory_type: "TLC",
        capacity: 1024,
        tbw: 1000,
        form_factor: "M.2 2280",
        interface: "M.2 PCIe",
      },
      storage_performance: { read_speed: 7300, write_speed: 6000 },
    });
    expect(drives(raw)).toEqual([
      ["FURY Renegade 500GB", 500, 7300, 3900],
      ["FURY Renegade with Heatsink 500GB", 500, 7300, 3900],
      ["FURY Renegade 1TB", 1000, 7300, 6000],
      ["FURY Renegade with Heatsink 1TB", 1000, 7300, 6000],
    ]);
  });

  it("applies a range to its capacities, despite the footnotes", () => {
    expect(
      drives({
        Model: "NV3 PCIe 4.0 NVMe SSD For high speed, low power storage needs\n",
        "Form Factor": "M.2 2280",
        Interface: "PCIe 4.0 x4 NVMe",
        "Capacities{{Footnote.N37130}}": "500GB, 1TB, 2TB, 4TB{{Footnote.N73751}}",
        "Sequential Read/Write":
          "500GB – 5,000/3,000MB/s 1TB – 6,000/4,000MB/s2TB - 4TB{{Footnote.N73751}} – 6,000/5,000MB/s",
        "Endurance (Total Bytes Written)": "500GB – 160TB1TB – 320TB2TB – 640TB4TB – 1280TB",
      })
    ).toEqual([
      ["NV3 500GB", 160, 5000, 3000],
      ["NV3 1TB", 320, 6000, 4000],
      ["NV3 2TB", 640, 6000, 5000],
      ["NV3 4TB", 1280, 6000, 5000],
    ]);
  });

  it("reads speeds written in words, and the units of the data center drives", () => {
    expect(
      drives({
        Model: "A400 SATA SSD",
        "Form factor": '2.5"',
        Interface: "SATA Rev. 3.0 (6Gb/s)",
        Capacities: "240GB, 480GB",
        "Baseline Performance{{Footnote.N56784}}":
          "Data Transfer (ATTO)240GB — up to 500MB/s Read and 350MB/s Write480GB — up to 500MB/s Read and 450MB/s Write",
        "Total Bytes Written (TBW)": "240GB — 80TB480GB — 160TB",
      })
    ).toEqual([
      ["A400 240GB", 80, 500, 350],
      ["A400 480GB", 160, 500, 450],
    ]);
    expect(
      drives({
        Model: "DC2000B PCIe 4.0 NVMe M.2 SSD Enterprise Class for Server Applications\n",
        "Form Factor": "M.2 2280",
        Interface: "PCIe 4.0 x4 NVMe",
        Capacities: "240GB, 480GB",
        "Sequential Read/Write": "240GB – 4500/400 MBs480GB – 7000/800 MBs",
        "Total Bytes Written (TBW)": "240GB – 175 TBW480GB – 350 TBW",
        Endurance: "240GB — (0.4 DWPD/5yrs)480GB — (0.4 DWPD/5yrs)",
      })
    ).toEqual([
      ["DC2000B 240GB", 175, 4500, 400],
      ["DC2000B 480GB", 350, 7000, 800],
    ]);
  });

  it("reports the interface of an external drive", () => {
    const { parts, issues } = map(SSD, {
      Model: "XS1000 External Solid State Drive (SSD) USB 3.2 Gen 2 External Drive\n",
      Interface: "USB 3.2 Gen 2",
      Speed: "Up to 1,050MB/s read, 1,000MB/s write",
      NAND: "3D",
      Capacities: "1TB, 2TB",
    });
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["ssd_spec.interface", "USB 3.2 Gen 2"],
    ]);
    expect(parts[1]).toMatchObject({
      name: "Kingston XS1000 External Solid State Drive (SSD) 2TB",
      ssd_spec: { memory_type: "3D", capacity: 2048 },
      storage_performance: { read_speed: 1050, write_speed: 1000 },
    });
    expect(parts[1].ssd_spec).not.toHaveProperty("form_factor");
  });
});

describe("Kingston RAM", () => {
  it("skips the categories of modules", () => {
    const url = "https://www.kingston.com/en/memory/client/ddr3-1600mts-non_ecc-unbuffered-sodimm";
    expect(map(RAM, { url }).skipped).toBe(true);
  });

  it("makes a part of each size and leaves out the lists not matched to them", () => {
    const { parts, issues } = map(RAM, {
      url: "https://www.kingston.com/en/memory/gaming/kingston-fury-impact-ddr4-memory",
      Model: "Kingston FURY Impact DDR4 Memory 8GB, 16GB and 32GB capacities up to 3200MT/s",
      Capacities: "Singles: 8GB, 16GBKit of 2: 16GB, 32GB",
      Frequencies: "2666MT/s, 2933MT/s, 3200MT/s",
      Latencies: "CL15, CL16, CL17, CL20",
      Voltage: "1.2V",
      Dimensions: "69.6mm x 30mm",
    });
    expect(parts.map(({ code_name }) => code_name)).toEqual([
      "FURY Impact DDR4 8GB (8GBx1)",
      "FURY Impact DDR4 16GB (16GBx1)",
      "FURY Impact DDR4 16GB (8GBx2)",
      "FURY Impact DDR4 32GB (16GBx2)",
    ]);
    expect(parts[2]).toMatchObject({
      series: "FURY Impact",
      ram_spec: { capacity: 16, kit: 2, voltage: 1.2, form_factor: "SO-DIMM", interface: "DDR4" },
    });
    expect(issues.map(({ field }) => field)).toEqual(["ram_spec.speed", "ram_spec.latency"]);
  });

  it("maps the DDR3 pages", () => {
    const { parts } = map(RAM, {
      url: "https://www.kingston.com/en/memory/gaming/kingston-fury-impact-ddr3-memory",
      Model: "Kingston FURY Impact DDR3 Memory",
      "Form Factor": "SODIMM",
      Speeds: "1866MT/s",
      "CAS Latencies": "11",
      Voltages: "1.35V or 1.5V",
      "Module Capacities": "8GB",
      "Kit Capacities": "16GB",
      "Module Dimensions": "67.6mm x 30mm",
    });
    expect(parts.map(({ name }) => name)).toEqual([
      "Kingston FURY Impact DDR3 8GB (8GBx1) 1866MT/s CL11",
      "Kingston FURY Impact DDR3 16GB (8GBx2) 1866MT/s CL11",
    ]);
    expect(parts[1].ram_spec).toEqual({
      speed: 1866,
      latency: [11],
      capacity: 16,
      kit: 2,
      form_factor: "SO-DIMM",
      interface: "DDR3",
    });
  });
});
