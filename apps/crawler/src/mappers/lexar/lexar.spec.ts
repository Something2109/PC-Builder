import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import RAM from "./ram";
import SSD from "./ssd";

const map = (source: MapperSource, slug: string, raw: Record<string, unknown>) =>
  mapRecord("Lexar", source, { url: `https://www.lexar.com/product/${slug}/`, ...raw });

/** Code name, endurance and speeds of each part. */
const drives = (slug: string, raw: Record<string, unknown>) =>
  map(SSD, slug, raw).parts.map(({ code_name, ssd_spec, storage_performance }) => [
    code_name,
    ssd_spec?.tbw,
    storage_performance?.read_speed,
    storage_performance?.write_speed,
  ]);

/** Code name, speed, latency and voltage of each part. */
const modules = (slug: string, raw: Record<string, unknown>) =>
  map(RAM, slug, raw).parts.map(({ code_name, ram_spec }) => [
    code_name,
    ram_spec?.speed,
    ram_spec?.latency?.join("-"),
    ram_spec?.voltage,
  ]);

describe("Lexar SSD", () => {
  it("makes a part of each capacity, despite footnotes glued to the labels", () => {
    const slug = "lexar-professional-nm800pro-with-heatsink-m-2-2280-pcie-gen4x4-nvme-ssd";
    const raw = {
      Capacity: "512GB/1TB/2TB",
      "Form Factor": "M.2 2280",
      Speed:
        "512GB — sequential read up to 7450MB/s, sequential write up to 3500MB/s, random 4K Read/Write up to 500/900K11 TB — sequential read up 7500MB/s, sequential write up to 6300MB/s, random 4K Read/Write up to 1000/1100K12TB — sequential read up 7500MB/s, sequential write up to 6500MB/s, random 4K Read/Write up to 1300/1200K1",
      TBW: "512GB: 500TBW, 1TB: 1000TBW, 2TB: 2000TBW",
      "NAND Flash": "3D TLC",
    };
    expect(drives(slug, raw)).toEqual([
      ["NM800 PRO with Heatsink 512GB", 500, 7450, 3500],
      ["NM800 PRO with Heatsink 1TB", 1000, 7500, 6300],
      ["NM800 PRO with Heatsink 2TB", 2000, 7500, 6500],
    ]);
    expect(map(SSD, slug, raw).parts[1]).toEqual({
      part: "ssd",
      brand: "Lexar",
      name: "Professional NM800 PRO with Heatsink M.2 2280 PCIe Gen4x4 NVMe SSD 1TB",
      code_name: "NM800 PRO with Heatsink 1TB",
      url: `https://www.lexar.com/product/${slug}/`,
      ssd_spec: {
        memory_type: "TLC",
        capacity: 1024,
        tbw: 1000,
        form_factor: "M.2 2280",
        interface: "M.2 PCIe",
      },
      storage_performance: { read_speed: 7500, write_speed: 6300 },
    });
  });

  it("reads the misspelled units", () => {
    expect(
      drives("lexar-nm610-pro-m-2-2280-pcie-gen3x4-nvme-ssd", {
        Capacity: "2TB / 1TB / 500GB ",
        "Forma Factor": "M.2 2280",
        Interface: "PCIe Gen3x4",
        Speed:
          "2TB— read up to 3300MB/s, write up to 2600MBs11TB— read up to 3300MB/s, write up to 2600MB1500GB— read up to 3300MB/s, write up to 1700MB/s1",
        TBW: " 2TB: 480TBW, 1TB: 240TBW, 500GB: 120TBW",
      })
    ).toEqual([
      ["NM610 PRO 2TB", 480, 3300, 2600],
      ["NM610 PRO 1TB", 240, 3300, 2600],
      ["NM610 PRO 500GB", 120, 3300, 1700],
    ]);
  });

  it("takes the capacities of the endurance when no list is given", () => {
    expect(
      drives("lexar-nm800-m-2-2280-nvme-ssd-1", {
        Interface: "PCIe Gen4x4",
        Performance:
          "1TB —up to 7400MB/s read, 5800MB s write1IOPS: up to R/W 400/750K512GB —up to 7000MB/s read,3000MB/s write1IOPS: up to R/W 200/550K",
        TBW: "512GB: 1500TB,1TB: 3000TB",
      })
    ).toEqual([
      ["NM800 512GB", 1500, 7000, 3000],
      ["NM800 1TB", 3000, 7400, 5800],
    ]);

    const slug = "lexar-nm100-m-2-2280-sata-iii-6gb-s-ssd";
    const sata = map(SSD, slug, {
      Interface: "SATA III (6Gb/s)",
      Performance: "128 GB – 512 GB sequential read up to 550 MB/sIOPS: up to 75/75K",
      TBW: "512 GB: 256 TB, 256 GB: 128 TB, 128 GB: 75 TB",
    });
    expect(sata.parts.map(({ storage_performance }) => storage_performance)).toEqual(
      Array(3).fill({ read_speed: 550 })
    );
    expect(sata.parts[0].ssd_spec).toMatchObject({ interface: "SATA", form_factor: "M.2 2280" });
    expect(sata.issues).toHaveLength(3);
  });

  it("skips the heatsink", () => {
    const result = map(SSD, "lexar-lpah100-m-2-2280-ssd-heatsink-1", { Weight: "45g" });
    expect(result).toMatchObject({ skipped: true, unread: [] });
  });
});

describe("Lexar RAM", () => {
  it("makes a part of each kit", () => {
    const { parts } = map(RAM, "lexar-ares-ddr4-desktop-memory", {
      Capacity: "16GB Kit (8GB*2) / 32GB Kit (16GB*2)",
      Interface: "288Pin",
      Speed: "3600Mbps1",
      "CAS Latency": "CL18-22-22-42 (XMP 2.0)1",
      Voltage: "1.35V (XMP 2.0)1",
    });
    expect(parts.map(({ code_name }) => code_name)).toEqual([
      "ARES DDR4 16GB (8GBx2) 3600MT/s",
      "ARES DDR4 32GB (16GBx2) 3600MT/s",
    ]);
    expect(parts[1]).toMatchObject({
      name: "ARES DDR4 Desktop Memory 32GB (16GBx2) 3600MT/s CL18",
      series: "ARES",
      ram_spec: {
        speed: 3600,
        capacity: 32,
        kit: 2,
        voltage: 1.35,
        latency: [18, 22, 22, 42],
        form_factor: "DIMM",
        interface: "DDR4",
      },
    });
  });

  it("matches the latency and voltage of each speed", () => {
    const slug = "lexar-ares-rgb-ddr5-desktop-memory-2";
    const raw = {
      Capacity: "32GB (2x16GB)",
      Interface: "288PIN",
      Speed:
        "5600MT/s1 6000MT/s1（LD5FU016G-R6000GDGA: CL34-38-38-76 ；LD5BU016G-R6000GDLA: CL30-36-36-68 ） 6800MT/s17200MT/s1",
      "CAS Latency":
        "5600MT/s ：CL32-36-36-68 6000MT/s：CL30-36-36-68 /CL34-38-38-766800MT/s：CL34-45-45-1087200MT/s：CL34-42-42-84 ",
      Voltage:
        "5600MT/s ：1.2V  6000MT/s：1.35V(CL30-36-36-68 ) /1.3V(CL34-38-38-76) 6800MT/s：1.4V(CL34-42-42-84） 7200MT/s：1.4V(CL34-42-42-84）",
    };
    expect(modules(slug, raw)).toEqual([
      ["ARES RGB DDR5 32GB (16GBx2) 5600MT/s", 5600, "32-36-36-68", 1.2],
      ["LD5BU016G-R6000GDLA", 6000, "30-36-36-68", 1.35],
      ["LD5FU016G-R6000GDGA", 6000, "34-38-38-76", 1.3],
      ["ARES RGB DDR5 32GB (16GBx2) 6800MT/s", 6800, undefined, 1.4],
      ["ARES RGB DDR5 32GB (16GBx2) 7200MT/s", 7200, "34-42-42-84", 1.4],
    ]);
    expect(map(RAM, slug, raw).issues.map(({ field }) => field)).toEqual(["ram_spec.latency"]);
  });

  it("matches lists in the order of the speeds, or labelled after the value", () => {
    expect(
      modules("lexar-ddr4-3200-2666-sodimm-laptop-memory", {
        Performance: " 3200Mbps/2666Mbps",
        "CAS Latency": "CL22/CL19",
        Voltage: "1.2V",
      })
    ).toEqual([
      ["DDR4 SODIMM 3200MT/s", 3200, "22", 1.2],
      ["DDR4 SODIMM 2666MT/s", 2666, "19", 1.2],
    ]);
    expect(
      modules("lexar-ddr5-sodimm-laptop-memory", {
        Performance: " 4800MT/s15600MT/s1",
        "CAS Latency": "CL40-39-39-76 (4800MT/s) CL46-45-45-90 (5600MT/s)",
        Voltage: "1.1V",
      })
    ).toEqual([
      ["DDR5 SODIMM 4800MT/s", 4800, "40-39-39-76", 1.1],
      ["DDR5 SODIMM 5600MT/s", 5600, "46-45-45-90", 1.1],
    ]);
  });

  it("does not match lists in the order of the profiles to the speeds", () => {
    const { parts, issues } = map(RAM, "lexar-hades-rgb-ddr4-desktop-memory", {
      Interface: "288 Pin",
      Speed: " 3600MT/s, 3200MT/s",
      Standard: "JEDEC / XMP 2.0",
      "CAS Latency": "CL19 / CL16-18-18-38",
      Voltage: "1.2V / 1.35V",
    });
    expect(parts.map(({ ram_spec }) => ram_spec)).toEqual([
      { speed: 3600, form_factor: "DIMM", interface: "DDR4" },
      { speed: 3200, form_factor: "DIMM", interface: "DDR4" },
    ]);
    expect(issues.map(({ field }) => field)).toEqual([
      "ram_spec.capacity",
      "ram_spec.latency",
      "ram_spec.voltage",
    ]);
  });

  it("does not guess the pairs of capacities and speeds", () => {
    const { parts, issues } = map(RAM, "lexar-thor-ddr4-udimm-desktop-memory", {
      Capacity: "8GB / 16GB / 16GB Kit (8GB*2) / 32GB Kit (16GB*2)",
      Interface: "288Pin",
      Speed: "3200MHz / 3600MT/s (XMP 2.0) ",
      "CAS Latency": "CL16-18-18-38 / CL18-22-22-42 ",
      Voltage: "1.35V ",
    });
    expect(parts.map(({ code_name }) => code_name)).toEqual([
      "THOR DDR4 UDIMM 8GB (8GBx1)",
      "THOR DDR4 UDIMM 16GB (16GBx1)",
      "THOR DDR4 UDIMM 16GB (8GBx2)",
      "THOR DDR4 UDIMM 32GB (16GBx2)",
    ]);
    expect(parts[2].ram_spec).toEqual({
      capacity: 16,
      kit: 2,
      voltage: 1.35,
      form_factor: "DIMM",
      interface: "DDR4",
    });
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["ram_spec.speed", "3200 / 3600"],
      ["ram_spec.latency", "16,18,18,38 / 18,22,22,42"],
    ]);
  });
});
