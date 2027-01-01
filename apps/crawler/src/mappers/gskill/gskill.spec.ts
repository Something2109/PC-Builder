import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import PSU from "./psu";
import RAM, { decodePartNumber } from "./ram";
import SSD from "./ssd";

const map = (source: MapperSource, raw: Record<string, unknown>) =>
  mapRecord("G.Skill", source, raw);

const ram = (path: string, spec: string[]) => ({
  url: `https://www.gskill.com/product/165/${path}`,
  "Memory Type": spec[0],
  Capacity: spec[1],
  "Tested Speed (XMP/EXPO)": spec[2],
  "Tested Latency (XMP/EXPO)": spec[3],
  "Tested Voltage (XMP/EXPO)": spec[4],
  "Registered/Unbuffered": "Unbuffered",
});

describe("G.Skill RAM", () => {
  it.each([
    ["F5-5200J3636C16GX2-TZ5RK", { speed: 5200, latency: [36, 36], kit: 2, capacity: 32 }],
    ["F4-3600C16Q2-64GTZKK", { speed: 3600, latency: [16], kit: 8, capacity: 64 }],
    ["F3-12800CL7D-4GBXH", { speed: 1600, latency: [7], kit: 2, capacity: 4 }],
    ["F3-3200C13D-8GTXDG", { speed: 3200, latency: [13], kit: 2, capacity: 8 }],
    ["F2-5400PHU2-2GBNT", { speed: 675, latency: [], kit: 2, capacity: 2 }],
  ])("decodes %s", (code, expected) => {
    expect(decodePartNumber(code)).toEqual(expected);
  });

  it("maps a page with two part numbers of one kit", () => {
    const { parts, issues, unread } = map(
      RAM,
      ram("374/1640164988/F5-5200J3636C16GX2-TZ5RK-F5-5200J3636C16GA2-TZ5RK", [
        "DDR5",
        "32GB (16GBx2)",
        "5200 MT/s",
        "36-36-36-83",
        "1.20V",
      ])
    );
    expect(unread).toEqual([]);
    expect(issues).toEqual([
      {
        field: "code_name",
        reason: "second part number of the same kit",
        value: "F5-5200J3636C16GA2-TZ5RK",
      },
    ]);
    expect(parts).toEqual([
      {
        part: "ram",
        brand: "G.Skill",
        name: "G.Skill Trident Z5 RGB DDR5 32GB (16GBx2) 5200MT/s CL36 F5-5200J3636C16GX2-TZ5RK",
        code_name: "F5-5200J3636C16GX2-TZ5RK",
        series: "Trident Z5 RGB",
        url: "https://www.gskill.com/product/165/374/1640164988/F5-5200J3636C16GX2-TZ5RK-F5-5200J3636C16GA2-TZ5RK",
        ram_spec: {
          speed: 5200,
          capacity: 32,
          kit: 2,
          voltage: 1.2,
          latency: [36, 36, 36, 83],
          form_factor: "DIMM",
          interface: "DDR5",
        },
      },
    ]);
  });

  it("maps old modules, without a range of voltages", () => {
    const { parts, issues } = map(
      RAM,
      ram("186/1536313283/F1-3200PHU1-1GBNS-EOL", [
        "DDR",
        "1GB (1GBx1)",
        "400 MT/s",
        "2.5-3-3-6",
        "2.50V~2.75V",
      ])
    );
    expect(parts[0]).toMatchObject({
      name: "G.Skill Value DDR 1GB (1GBx1) 400MT/s CL2.5 F1-3200PHU1-1GBNS",
      code_name: "F1-3200PHU1-1GBNS",
      ram_spec: { speed: 400, latency: [2.5, 3, 3, 6], kit: 1, interface: "DDR1" },
    });
    expect(parts[0].ram_spec?.voltage).toBeUndefined();
    expect(issues.map(({ field }) => field)).toEqual(["ram_spec.voltage"]);
  });

  it("drops the values contradicting the part number", () => {
    const other = map(
      RAM,
      ram("180/1532585428/F2-6400CL5Q-16GBPQ", [
        "DDR2",
        "4GB (2GBx2)",
        "667 MT/s",
        "4-4-4-12",
        "1.80V",
      ])
    );
    expect(other.parts[0].name).toBe("G.Skill Performance DDR2 F2-6400CL5Q-16GBPQ");
    expect(other.parts[0].ram_spec).toEqual({ form_factor: "DIMM", interface: "DDR2" });

    const capacity = map(
      RAM,
      ram("175/1532315176/F3-12800CL7Q-8GBRM", [
        "DDR3",
        "16GB (4GBx4)",
        "1600 MT/s",
        "7-8-7-24",
        "1.60V",
      ])
    );
    expect(capacity.issues.map(({ field }) => field)).toEqual(["ram_spec.capacity"]);
    expect(capacity.parts[0].ram_spec).toMatchObject({ speed: 1600, kit: 4, voltage: 1.6 });
  });
});

describe("G.Skill SSD", () => {
  it("keeps the highest of two measures and reports the PCIe card", () => {
    const { parts, issues } = map(SSD, {
      url: "https://www.gskill.com/product/9/196/1540177597/FM-PCx8G2R4-480G-EOL",
      "Form Factor": "Half Height",
      Capacity: "480GB",
      Interface: "PCI-Express 2.0 x8",
      "Memory Components": "MLC",
      "Max Read Speed": "2,000MB/s (Iometer)",
      "Max Write Speed": "2,000MB/s (Iometer)",
      "Sequential Read": "1,900MB/s (CrystalDiskMark)",
      "Sequential Write": "1,050MB/s (CrystalDiskMark)",
    });
    expect(parts[0]).toMatchObject({
      name: "G.Skill Phoenix Blade SSD 480GB FM-PCx8G2R4-480G",
      ssd_spec: { memory_type: "MLC", capacity: 480 },
      storage_performance: { read_speed: 2000, write_speed: 2000 },
    });
    expect(issues.map(({ field }) => field)).toEqual([
      "ssd_spec.form_factor",
      "ssd_spec.interface",
    ]);
  });
});

describe("G.Skill PSU", () => {
  it("removes the category word of the series", () => {
    const { parts } = map(PSU, {
      url: "https://www.gskill.com/product/90/199/1541063312/PS750G-Power-Supply",
      Series: "RIPJAWS PSU",
      "Part Number": "GP-GD750A-CWV1",
    });
    expect(parts[0]).toMatchObject({
      name: "G.Skill PS750G Power Supply GP-GD750A-CWV1",
      series: "Ripjaws",
    });
  });

  it("counts every kind of connector", () => {
    const { parts, issues } = map(PSU, {
      url: "https://www.gskill.com/product/90/399/1675933691/MB650B-Power-Supply",
      Series: "MB Series",
      "Part Number": "GP-BZ650A-CWMB1",
      "Power Rating": "650 Watts",
      "80 PLUS": "Bronze",
      Modular: "Semi",
      "ATX 20+4pin Connector": "1",
      "EPS 8pin (4+4) Connector": "1x (4+4pin), 1x (8-pin)",
      "4-Pin Peripheral Connector": "2",
      "PCIe 8pin (6+2) Connector": "2",
      "SATA Connector": "5",
      "Floppy Connector": "1",
      "Dimension, Product": "140 x 150 x 86mm",
    });
    expect(issues).toEqual([]);
    expect(parts[0]).toMatchObject({
      name: "G.Skill MB650B Power Supply GP-BZ650A-CWMB1",
      code_name: "GP-BZ650A-CWMB1",
      series: "MB",
      psu_spec: {
        wattage: 650,
        efficiency: "80 PLUS Bronze",
        form_factor: "ATX PS/2",
        width: 150,
        length: 140,
        height: 86,
        modular: "Semi-Modular",
      },
      psu_connector: [
        { type: "ATX Main 20 + 4 pin", count: 1 },
        { type: "ATX 12V 4 + 4 pin", count: 2 },
        { type: "Molex 4 pin", count: 2 },
        { type: "PCIe 6 + 2 pin", count: 2 },
        { type: "SATA", count: 5 },
        { type: "Floppy Disk 4 pin", count: 1 },
      ],
    });
  });
});

describe("G.Skill AIO", () => {
  it("fills the block, the sockets, the radiator and the fans", () => {
    const { parts, issues } = map(AIO, {
      url: "https://www.gskill.com/product/353/356/1609405520/ENKI-240-AIO-EOL",
      "Model Number": "ENKI 240",
      "Part Number": "GW-DTNL9A1P-A240XG1",
      "Material (Water Block)": "Copper, Plastic",
      "Dimensions (Radiator)": "27.7 x 12.0 x 2.7cm",
      "Material (Radiator)": "Aluminum",
      "Fan Quantity": "2",
      "Fan Dimensions": "120 x 120 x 25mm",
      "Fan Speed": "2100±10% RPM",
      "Fan Airflow": "23.6~93.5 CFM",
      "Fan Air Pressure": "0.2~1.86 mmH2O",
      "Fan Noise": "15.3~29.6 dBA",
      "Fan Bearing": "Hydro Bearing",
      "Fan Power Consumption": "DC 12V, 0.23A, 2.76W",
      "Fan Connector": "4-Pin PWM",
      "Socket Compatibility": "Intel Socket 1200, 2011, 2011-3, 2066AMD Socket AM4, AM3+, FM2",
    });
    expect(issues.map(({ field }) => field)).toEqual([]);
    expect(parts[0]).toMatchObject({
      name: "G.Skill ENKI 240 AIO GW-DTNL9A1P-A240XG1",
      cpu_block_spec: { plate: "Copper" },
      cpu_block_socket: ["LGA1200", "LGA2011", "LGA2011-3", "LGA2066", "AM4", "AM3+", "FM2"].map(
        (socket) => ({ socket })
      ),
      radiator_spec: {
        form_factor: "240",
        length: 277,
        width: 120,
        height: 27,
        material: "Alluminium",
      },
      fan_spec: {
        form_factor: "120",
        count: 2,
        voltage: 12,
        speed: 2100,
        airflow: 93.5,
        static_pressure: 1.86,
        noise: 29.6,
        bearing: "Hydraulic",
        connector: "4 pin",
      },
    });
  });
});

describe("G.Skill case", () => {
  it("makes a part of each color, with a row for each side and size", () => {
    const { parts, issues } = map(Case, {
      url: "https://www.gskill.com/product/365/387/1659947378/MD2-ATX-Case",
      "Part Number": "GC-AKGW1-MD2 (Black)GC-AWGW1-MD2 (White)",
      "Form Factor": "ATX Mid-Tower",
      "Motherboard Compatibility": "EATX, ATX, mATX, Mini-ITX",
      "Power Supply Compatibility": "ATX",
      "Max CPU Cooler Height": "≤170mm",
      "Max GPU Length": "330mm230mm (w/ HDD installed)",
      "Case Fan Compatibility": "(Front) 3x 120mm/140mm(Top) 3x 120mm / 2x 140mm(Rear) 1x 120mm",
      "Radiator Compatibility": "(Front) 240mm; 280mm(Rear) 120mm",
      "2.5in Drive Bay": "2",
      "3.5in Drive Bay": "-",
      "2.5in/3.5in Drive Bay (Convertible)": "2",
      "Front Panel Ports": "2x USB 3.01x USB Type-C1x Line-Out1x Mic-In",
      "Dimensions (LxWxH)": "447 x 220 x 491mm",
    });
    expect(parts.map(({ name, code_name }) => [name, code_name])).toEqual([
      ["G.Skill MD2 ATX Case Black GC-AKGW1-MD2", "GC-AKGW1-MD2"],
      ["G.Skill MD2 ATX Case White GC-AWGW1-MD2", "GC-AWGW1-MD2"],
    ]);
    expect(issues).toEqual([
      {
        field: "case_spec.max_graphic_card_length",
        reason: "shorter with other parts installed",
        value: "330mm230mm (w/ HDD installed)",
      },
      {
        field: "external_ports",
        reason: "USB port without its speed",
        value: "1x USB Type-C",
      },
    ]);
    expect(parts[1]).toMatchObject({
      case_spec: {
        form_factor: "Mid-Tower",
        length: 447,
        width: 220,
        height: 491,
        max_cooler_height: 170,
        max_graphic_card_length: 330,
      },
      case_mainboard_support: [
        { form_factor: "EATX" },
        { form_factor: "ATX" },
        { form_factor: "microATX" },
        { form_factor: "Mini-ITX" },
      ],
      case_fan_support: [
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 3 },
        { case_side: "Top", form_factor: "120", count: 3 },
        { case_side: "Top", form_factor: "140", count: 2 },
        { case_side: "Rear", form_factor: "120", count: 1 },
      ],
      case_radiator_support: [
        { case_side: "Front", form_factor: "240" },
        { case_side: "Front", form_factor: "280" },
        { case_side: "Rear", form_factor: "120" },
      ],
      case_hard_drive_support: [
        { place: "Drive Bay", form_factor: "2.5", count: 4 },
        { place: "Drive Bay", form_factor: "3.5", count: 2 },
      ],
      case_psu_support: [{ psu_support: "ATX PS/2" }],
      external_ports: [
        { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
        { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
        { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
      ],
    });
  });
});
