import { mapRecord } from "../core/run";
import AIO from "./aio";
import CASE from "./case";
import GRAPHIC_CARD from "./graphic-card";
import MAINBOARD from "./mainboard";
import PSU from "./psu";
import SSD from "./ssd";

const aio = (raw: Record<string, unknown>) => mapRecord("MSI", AIO, raw);
const chassis = (raw: Record<string, unknown>) => mapRecord("MSI", CASE, raw);
const graphicCard = (raw: Record<string, unknown>) => mapRecord("MSI", GRAPHIC_CARD, raw);
const mainboard = (raw: Record<string, unknown>) => mapRecord("MSI", MAINBOARD, raw);
const psu = (raw: Record<string, unknown>) => mapRecord("MSI", PSU, raw);
const ssd = (raw: Record<string, unknown>) => mapRecord("MSI", SSD, raw);

describe("MSI coolers", () => {
  it("writes one row for each socket of the Intel and AMD lists", () => {
    const { parts, issues, unread } = aio({
      Model: "\n    MEG CORELIQUID S280        ",
      "Radiator  Size": "280 mm",
      "Radiator Dimensions (WxDxH)": "315 x 143 x 30 mm / 12.4 x 5.63 x 1.18 inches",
      "Radiator Material": "Aluminum",
      "Water Cooling Tube Material": "Black Rubber + Mesh",
      "Number of Fans": "2",
      "Fan Dimensions (WxDxH)": "140 x 140 x 27.5mm / 5.51 x 5.51 x 1.08 inches",
      "Fan Air Flow": "82.27 CFM",
      "Fan Bearing": "Hydro-Dynamic Bearing",
      "Fan Rated Current": "0.55 A (MAX)",
      "Fan Power Consumption": "6.6 W (MAX)",
      "PWM Mode": "Yes",
      "Fan Connector": "4 pin PWM",
      "Pump Noise Level": "21.2 dBA",
      "Pump Rated Current": "0.3 A",
      "Pump Power Consumption": "4W",
      "Pump Speed": "2800 +/-300 RPM (PWM controlled)",
      "Pump Connector": "4 pin PWM",
      "Cold Plate Material": "Copper",
      "Block Dimensions (WxDxH)": "95 x 95 x 83.53 mm",
      "Intel Socket Support":
        "LGA 1700 / 1200 / 1151 / 1150 / 1155 / 1156\n    LGA 2066 / 2011-3 / 2011",
      "AMD Socket Support": "AM5 / AM4",
      "Interface Connector": "USB 2.0 pin header",
      "Power Connector": "SATA",
    });

    expect(parts).toEqual([
      {
        part: "aio",
        name: "MSI MEG CORELIQUID S280",
        code_name: "MEG CORELIQUID S280",
        series: "MEG",
        brand: "MSI",
        fan_spec: {
          form_factor: "140",
          width: 140,
          length: 140,
          height: 27.5,
          count: 2,
          airflow: 82.27,
          bearing: "Fluid dynamic",
          connector: "4 pin",
        },
        cpu_block_spec: { plate: "Copper" },
        cpu_block_socket: [
          { socket: "LGA1700" },
          { socket: "LGA1200" },
          { socket: "LGA1151" },
          { socket: "LGA1150" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
          { socket: "LGA2066" },
          { socket: "LGA2011-3" },
          { socket: "LGA2011" },
          { socket: "AM5" },
          { socket: "AM4" },
        ],
        pump_spec: {
          wattage: 4,
          width: 95,
          length: 95,
          height: 83.53,
          power_connector: "SATA",
          control_connector: "4 pin",
        },
        radiator_spec: {
          form_factor: "280",
          width: 143,
          length: 315,
          height: 30,
          material: "Alluminium",
        },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("writes one part for each color of the page", () => {
    const { parts, issues, unread } = aio({
      Model: "\n    MAG CORELIQUID I360 / WHITE        ",
      "Radiator  Size": "360 mm",
      "Radiator Dimensions (WxDxH)": "394 x 120 x 27 mm / 15.5 x 4.7 x 1.06 inches",
      "Radiator Material": "Aluminum",
      "Water Cooling Tube Material": "EPDM",
      "Number of Fans": "3",
      "Fan Dimensions (WxDxH)": "120 x 120 x 25 mm / 4.7 x 4.7 x 0.98 inches",
      "Fan Air Flow": "70.7 CFM",
      "Fan Bearing": "Loop Dynamic Bearing(LDB)",
      "Fan Rated Current": "0.2A (MAX:0.3A)",
      "Fan Power Consumption": "2.4W (MAX:3.6W)",
      "PWM Mode": "Yes",
      "Fan Connector": "5V ARGB 3-PIN Header",
      "Pump Noise Level": "20 dBA (avg.)",
      "Pump Rated Current": "0.32A (Max: 0.5A)",
      "Pump Power Consumption": "3.84W (Max: 6W)",
      "Pump Speed": "3400 RPM ± 10%",
      "Pump Connector":
        "PWM 4-PIN Header\n    5V ARGB  3-PIN Header ( Female )\n    5V ARGB 3-PIN Header ( male )",
      "Cold Plate Material": "Copper",
      "Block Dimensions (WxDxH)": "69.1 x 74 x 62.45 mm",
      "Intel Socket Support": "LGA 1150/1151/1155/1156/1200/1700 + Next gen",
      "AMD Socket Support": "AM5 / AM4",
    });

    expect(parts).toEqual([
      {
        part: "aio",
        name: "MSI MAG CORELIQUID I360",
        code_name: "MAG CORELIQUID I360",
        series: "MAG",
        brand: "MSI",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 3,
          airflow: 70.7,
          rgb: "3 pin 5V Addressable RGB",
        },
        cpu_block_spec: { plate: "Copper", rgb: "3 pin 5V Addressable RGB" },
        cpu_block_socket: [
          { socket: "LGA1150" },
          { socket: "LGA1151" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
          { socket: "LGA1200" },
          { socket: "LGA1700" },
          { socket: "AM5" },
          { socket: "AM4" },
        ],
        pump_spec: {
          wattage: 6,
          width: 69.1,
          length: 74,
          height: 62.45,
          control_connector: "4 pin",
        },
        radiator_spec: {
          form_factor: "360",
          width: 120,
          length: 394,
          height: 27,
          material: "Alluminium",
        },
      },
      {
        part: "aio",
        name: "MSI MAG CORELIQUID I360 White",
        code_name: "MAG CORELIQUID I360 WHITE",
        series: "MAG",
        brand: "MSI",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 3,
          airflow: 70.7,
          rgb: "3 pin 5V Addressable RGB",
        },
        cpu_block_spec: { plate: "Copper", rgb: "3 pin 5V Addressable RGB" },
        cpu_block_socket: [
          { socket: "LGA1150" },
          { socket: "LGA1151" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
          { socket: "LGA1200" },
          { socket: "LGA1700" },
          { socket: "AM5" },
          { socket: "AM4" },
        ],
        pump_spec: {
          wattage: 6,
          width: 69.1,
          length: 74,
          height: 62.45,
          control_connector: "4 pin",
        },
        radiator_spec: {
          form_factor: "360",
          width: 120,
          length: 394,
          height: 27,
          material: "Alluminium",
        },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "fan_spec.bearing",
        reason: "no matching value",
        value: "Loop Dynamic Bearing(LDB)",
      },
    ]);
    expect(unread).toEqual([]);
  });
});

describe("MSI cases", () => {
  it("splits the colors, and counts a bay for both sizes it takes", () => {
    const { parts, issues, unread } = chassis({
      Model: "\n    MAG FORGE M100R / WHITE        ",
      "Product Name": "MAG FORGE M100R",
      "Case Form Factor": "Micro ATX Tower",
      "Motherboard Form Factor Support": "Micro-ATX / Mini-ITX",
      "I/O Ports": "2x USB 2.0 Type-A\n    1x USB 3.2 Gen 1 Type-A\n    1x Audio\n    1x Mic",
      "Drive Mount Support": '2x 2.5"\n    1x 2.5" / 3.5"\n    1x 3.5"',
      "Expansion Slots": "4",
      "Maximum GPU Length": "300 mm / 11.81 inches",
      "Maximum CPU Cooler Height": "160 mm / 6.3 inches",
      "Power Supply Support": "ATX",
      "Maximum PSU Length": '300 mm / 11.81 inches  (without 3.5" HDD tray installed)',
      "Fan Size Support": "Front: 3 x 120 mm\n    Top: 2 x 120 mm\n    Rear:1 x 120 mm",
      "Pre-installed Fan Size": "Front: 3 x 120mm\n    Rear: 1 x 120mm",
      "Radiator Size Support": "Front: 120 / 240  mm\n    Top: 120 / 240  mm\n    Rear: 120 mm",
      "Dimensions (DxWxH)": "388 x 200 x 423mm / 15.28 x 7.87 x 16.65 inches",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "MSI MAG FORGE M100R",
        code_name: "MAG FORGE M100R",
        series: "MAG",
        brand: "MSI",
        case_spec: {
          form_factor: "Micro-Tower",
          width: 200,
          length: 388,
          height: 423,
          expansion_slot: 4,
          max_cooler_height: 160,
          max_psu_length: 300,
          max_graphic_card_length: 300,
        },
        case_mainboard_support: [{ form_factor: "microATX" }, { form_factor: "Mini-ITX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 3 },
          { case_side: "Top", form_factor: "120", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ],
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "2.5", count: 3 },
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
        ],
        case_radiator_support: [
          { case_side: "Front", form_factor: "120" },
          { case_side: "Front", form_factor: "240" },
          { case_side: "Top", form_factor: "120" },
          { case_side: "Top", form_factor: "240" },
          { case_side: "Rear", form_factor: "120" },
        ],
        case_psu_support: [{ psu_support: "ATX PS/2" }],
        external_ports: [
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
        ],
      },
      {
        part: "case",
        name: "MSI MAG FORGE M100R White",
        code_name: "MAG FORGE M100R WHITE",
        series: "MAG",
        brand: "MSI",
        case_spec: {
          form_factor: "Micro-Tower",
          width: 200,
          length: 388,
          height: 423,
          expansion_slot: 4,
          max_cooler_height: 160,
          max_psu_length: 300,
          max_graphic_card_length: 300,
        },
        case_mainboard_support: [{ form_factor: "microATX" }, { form_factor: "Mini-ITX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 3 },
          { case_side: "Top", form_factor: "120", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ],
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "2.5", count: 3 },
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
        ],
        case_radiator_support: [
          { case_side: "Front", form_factor: "120" },
          { case_side: "Front", form_factor: "240" },
          { case_side: "Top", form_factor: "120" },
          { case_side: "Top", form_factor: "240" },
          { case_side: "Rear", form_factor: "120" },
        ],
        case_psu_support: [{ psu_support: "ATX PS/2" }],
        external_ports: [
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reads the fans, the radiators and the disks of each position", () => {
    const { parts, issues, unread } = chassis({
      Model: "\n    MPG QUIETUDE 100S        ",
      "Product Name": "MPG QUIETUDE 100S",
      "Case Form Factor": "Mid-Tower",
      "Motherboard Form Factor Support": "ATX / Micro-ATX / Mini-ITX",
      "I/O Ports":
        "2 x USB 3.2 Gen 1 Type-A (5Gbps)\n    1 x USB 3.2 Gen 2x2 Type-C (20Gbps)\n    1 x Audio-out\n    1 x Mic-in",
      "Drive Mount Support": "2 x 2.5”  / 2 x 3.5”",
      "Expansion Slots": "7",
      "Maximum GPU Length": "380 mm / 15 inches",
      "Maximum CPU Cooler Height": "175 mm / 6.89 inches",
      "Power Supply Support": "ATX",
      "Maximum PSU Length": "220 mm / 8.66 inches",
      "Fan Size Support":
        "Front: 3 x 120 mm / 3 x 140 mm\n    Top: 3 x 120 mm / 2 x 140 mm\n    Rear: 1 x 120 mm",
      "Pre-installed Fan Size": "Rear: 1 x 120 mm",
      "Radiator Size Support":
        "Front: 120 / 140 / 240 / 280 / 360 mm\n    Top: 120 / 140 / 240 / 280 / 360 mm\n    Rear: 120 mm",
      "Dimensions (DxWxH)": "475 x 231 x 490 mm / 18.7 x 9.1 x 19.3 inches",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "MSI MPG QUIETUDE 100S",
        code_name: "MPG QUIETUDE 100S",
        series: "MPG",
        brand: "MSI",
        case_spec: {
          form_factor: "Mid-Tower",
          width: 231,
          length: 475,
          height: 490,
          expansion_slot: 7,
          max_cooler_height: 175,
          max_psu_length: 220,
          max_graphic_card_length: 380,
        },
        case_mainboard_support: [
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
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "2.5", count: 2 },
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
        ],
        case_radiator_support: [
          { case_side: "Front", form_factor: "120" },
          { case_side: "Front", form_factor: "140" },
          { case_side: "Front", form_factor: "240" },
          { case_side: "Front", form_factor: "280" },
          { case_side: "Front", form_factor: "360" },
          { case_side: "Top", form_factor: "120" },
          { case_side: "Top", form_factor: "140" },
          { case_side: "Top", form_factor: "240" },
          { case_side: "Top", form_factor: "280" },
          { case_side: "Top", form_factor: "360" },
          { case_side: "Rear", form_factor: "120" },
        ],
        case_psu_support: [{ psu_support: "ATX PS/2" }],
        external_ports: [
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("MSI case clearance", () => {
  it("reads the length of the graphic card in millimeters, without the note below", () => {
    const { parts, unread } = chassis({
      Model: "MAG PANO",
      "Maximum GPU Length": "390 mm / 15.35 inches\n*Support horizontal installation only.",
      "Maximum GPU Height": "150 mm / 5.91 inches",
    });
    expect(parts[0].case_spec).toEqual({ max_graphic_card_length: 390 });
    expect(unread).toEqual([]);
  });
});

describe("MSI graphic cards", () => {
  it("takes the highest clock of the modes", () => {
    const { parts, issues, unread } = graphicCard({
      Model: "\n    GeForce RTX™ 3090 Ti SUPRIM SE 24G        ",
      "Model Name": "GeForce RTX™ 3090 Ti SUPRIM SE 24G",
      "Graphics Processing Unit": "NVIDIA® GeForce RTX™ 3090 Ti",
      Interface: "PCI Express® Gen 4",
      "Core Clocks":
        "Extreme Performance: 1875 MHz (MSI Center)\n    Boost: 1860 MHz (GAMING & SILENT Mode)",
      "CUDA® CORES": "10752 Units",
      "Memory Speed": "21 Gbps",
      Memory: "24GB GDDR6X",
      "Memory Bus": "384-bit",
      Output:
        "DisplayPort x 3 (v1.4a)\n    HDMI™ x 1 (2.1) (Supports 4K 120Hz HDR, 8K 60Hz HDR and Variable Refresh Rate as specified in HDMI™ 2.1)",
      "Power consumption": "450W",
      "Power connectors": "16-pin x 1",
      "Recommended PSU": "850 W",
      "Card Dimension (mm)": "338 x 140 x 71 mm",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "MSI GeForce RTX 3090 Ti SUPRIM SE 24G",
        code_name: "GeForce RTX 3090 Ti SUPRIM SE 24G",
        series: "SUPRIM",
        brand: "MSI",
        gpu_performance: { boost_frequency: 1.875, tdp: 450 },
        gpu_memory: { type: "GDDR6X", speed: 21000, capacity: 24, bus_width: 384 },
        graphic_card_spec: {
          width: 140,
          length: 338,
          height: 71,
          pcie: 4,
          minimum_psu: 850,
          power_connector: "12VHPWR",
          power_connector_count: 1,
        },
        graphic_card_external_port: [
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
          { type: "HDMI", name: "HDMI 2.1 Type A, Standard", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reports a mix of 8 and 6 pin connectors", () => {
    const { parts, issues, unread } = graphicCard({
      Model: "\n    GeForce RTX™ 3060 Ti GAMING 8G LHR        ",
      "Model Name": "GeForce RTX™ 3060 Ti GAMING 8G LHR",
      "Graphics Processing Unit": "NVIDIA® GeForce RTX™ 3060 Ti",
      Interface: "PCI Express® Gen 4",
      "Core Clocks": "Boost: 1710 MHz",
      "CUDA® CORES": "4864",
      "Memory Speed": "14 Gbps",
      Memory: "8GB GDDR6",
      "Memory Bus": "256-bIt",
      Output:
        "DisplayPort x 3 (v1.4a)\n    HDMI™ x 1 (Supports 4K@120Hz as specified in HDMI™ 2.1)",
      "Power consumption": "220W",
      "Power connectors": "8-pin x 1 + 6-pin x 1",
      "Recommended PSU": "600W",
      "Card Dimension (mm)": "278 x 131 x 51 mm",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "MSI GeForce RTX 3060 Ti GAMING 8G LHR",
        code_name: "GeForce RTX 3060 Ti GAMING 8G LHR",
        series: "GAMING",
        brand: "MSI",
        gpu_performance: { boost_frequency: 1.71, tdp: 220 },
        gpu_memory: { type: "GDDR6", speed: 14000, capacity: 8, bus_width: 256 },
        graphic_card_spec: { width: 131, length: 278, height: 51, pcie: 4, minimum_psu: 600 },
        graphic_card_external_port: [
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
          { type: "HDMI", name: "HDMI 2.1 Type A, Standard", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "graphic_card_spec.power_connector",
        reason: "mixed connectors",
        value: "8-pin x 1 + 6-pin x 1",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("reads outputs that are separated by slashes, without inventing versions", () => {
    const { parts, issues, unread } = graphicCard({
      Model: "\n    N730K-2GD3/LP        ",
      "Graphics Processing Unit": "NVIDIA GeForce® GT 730",
      Interface: "PCI Express 2.0",
      "Core Clocks": "Boost:  902 MHz",
      "CUDA® CORES": "384 Units",
      "Memory Speed": "1600 MHz",
      Memory: "2GB DDR3",
      "Memory Bus": "64-bit",
      Output: "DL-DVI-D/HDMI™/D-SUB",
      "Power consumption": "23W",
      "Recommended PSU": "300W",
      "Card Dimension (mm)": "146 x 69 x 21mm",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "MSI N730K-2GD3/LP",
        code_name: "N730K-2GD3/LP",
        brand: "MSI",
        gpu_performance: { boost_frequency: 0.902, tdp: 23 },
        gpu_memory: { type: "DDR3", speed: 1600, capacity: 2, bus_width: 64 },
        graphic_card_spec: { width: 69, length: 146, height: 21, pcie: 2, minimum_psu: 300 },
        graphic_card_external_port: [
          { type: "DVI", name: "DVI-D", count: 1 },
          { type: "VGA", name: "VGA", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      { field: "graphic_card_port", reason: "no matching port, or no version", value: "HDMI™/" },
    ]);
    expect(unread).toEqual([]);
  });
});

describe("MSI power supplies", () => {
  it("counts the connectors of each kind", () => {
    const { parts, issues, unread } = psu({
      Model: "\n    MEG Ai1000P PCIE5        ",
      "Efficiency Rating": "80 PLUS Platinum (up to 92%)",
      Modular: "Yes (full modular)",
      "Fan Size": "120 mm",
      "Fan Bearing": "Hydro Dynamic Bearing",
      "Dimensions (DxWxH)": "160 x 150 x 86 mm",
      "Power Watt": "1000W",
      "ATX (24 pin)": "1",
      "EPS (8 pin)": "1",
      "EPS (4+4 pin)": "1",
      "PCI-E 5.0 (16 pin)": "1 (600W)",
      "PCI-E (6+2 pin)": "8",
      "SATA (15 pin)": "12",
      "MOLEX (4 pin)": "4",
      "FDD (4 pin)": "1",
    });

    expect(parts).toEqual([
      {
        part: "psu",
        name: "MSI MEG Ai1000P PCIE5",
        code_name: "MEG Ai1000P PCIE5",
        series: "MEG",
        brand: "MSI",
        psu_spec: {
          wattage: 1000,
          efficiency: "80 PLUS Platinum",
          width: 150,
          length: 160,
          height: 86,
          form_factor: "ATX PS/2",
          modular: "Full-Modular",
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "PCIe 6 + 2 pin", count: 8 },
          { type: "12VHPWR", count: 1 },
          { type: "SATA", count: 12 },
          { type: "Molex 4 pin", count: 4 },
          { type: "Floppy Disk 4 pin", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("MSI disks", () => {
  it("keeps to what the name states", () => {
    const { parts, issues, unread } = ssd({
      Model: "\n    SPATIUM M570 PRO PCIe 5.0 NVMe M.2 FROZR        ",
    });

    expect(parts).toEqual([
      {
        part: "ssd",
        name: "MSI SPATIUM M570 PRO PCIe 5.0 NVMe M.2 FROZR",
        code_name: "SPATIUM M570 PRO PCIe 5.0 NVMe M.2 FROZR",
        series: "SPATIUM",
        brand: "MSI",
        ssd_spec: { interface: "M.2 PCIe" },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("does not invent a PCIe version or series", () => {
    const { parts, issues, unread } = ssd({ Model: "\n    M390 NVMe M.2        " });

    expect(parts).toEqual([
      {
        part: "ssd",
        name: "MSI M390 NVMe M.2",
        code_name: "M390 NVMe M.2",
        brand: "MSI",
        ssd_spec: { interface: "M.2 PCIe" },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("MSI mainboards", () => {
  it("reads the glued lists, and counts a slot once whatever the processor", () => {
    const { parts, issues, unread } = mainboard({
      Model: "\n    MPG B650 CARBON WIFI        ",
      Chipset: "AMD B650",
      CPU: "Supports AMD Ryzen™ 8000/ 7000 Series Desktop ProcessorsSocket AM5",
      Memory: "4x DDR5, Maximum Memory Capacity 256GB",
      "Onboard Graphics":
        "1x HDMI™Support HDMI™ 2.1 with HDR, maximum resolution of 4K 60Hz*1x DisplayPortSupport DP 1.4, maximum resolution of 8K 60Hz**Available only on processors featuring integrated graphics. Graphics specifications may vary depending on the CPU installed.",
      Slot: "2x PCI-E x16 slot• Supports x16/x4 (For Ryzen™ 9000 and 7000 Series processors)\n    • Supports x8/x4 (For Ryzen™ 7 8700G and Ryzen™ 5 8600G processors)\n    • Supports x4/x2 (For Ryzen™ 5 8500G processor)1x PCI-E x1 slotPCI_E1 Gen PCIe 4.0 supports up to x16 (From CPU) PCI_E2 Gen PCIe 4.0 supports up to x4 (From CPU) PCI_E3 Gen PCIe 3.0 supports up to x1 (From Chipset) * PCI_E1, M2_2 & M2_3 share the bandwidth. PCI_E1 will run at x8 speed when\n    installing devices in M2_2 or M2_3 slots. Please see manual for more details.",
      Storage:
        "4x M.2M.2_1 Source (From CPU) supports up to PCIe 5.0 x4 , supports 2280/2260 devices M.2_2 Source (From CPU) supports up to PCIe 4.0 x4 , supports 2280/2260 devices M.2_3 Source (From CPU) supports up to PCIe 4.0 x4 , supports 2280/2260 devices M.2_4 Source (From Chipset) supports up to PCIe 4.0 x4 , supports 22110/2280/2260 devices 6x SATA 6G• M2_2 & M2_3 will not be available when Ryzen™ 7 8700G, Ryzen™ 5 8600G & Ryzen™ 5 8500G  is installed",
      USB: "2x USB 2.0 (Rear)4x USB 2.0 (Front)2x USB 5Gbps Type A (Front)7x USB 10Gbps Type A (Rear)1x USB 10Gbps Type C (Front)1x USB 20Gbps Type C (Rear)",
      LAN: "Realtek® RTL8125 2.5Gbps LAN",
      "Internal IO":
        "1x Power Connector(ATX_PWR)2x Power Connector(CPU_PWR)1x CPU Fan1x Pump Fan5x System Fan2x Front Panel (JFP)1x Chassis Intrusion (JCI)1x Front Audio (JAUD)1x Tuning Controller connector(JDASH)3x Addressable V2 RGB LED connector (JARGB_V2)1x RGB LED connector(JRGB)1x TPM pin header(Support TPM 2.0)4x USB 2.0 ports2x USB 5Gbps Type A ports1x USB 10Gbps Type C ports",
      "BACK PANEL PORTS":
        "Clear CMOS / Flash BIOS\n    Display Port\n    2.5G LAN\n    USB 2.0 (Type-A)\n    Audio Connectors\n    HDMI™\n    USB 10Gbps (Type-A)\n    USB 10Gbps (Type-A)\n    USB 20Gbps (Type-C)\n    Wi-Fi / Bluetooth\n    Optical S/PDIF Out",
      "PCB Info": "ATX243.84mmx304.8mm",
    });

    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "MSI MPG B650 CARBON WIFI",
        code_name: "MPG B650 CARBON WIFI",
        series: "MPG",
        brand: "MSI",
        mainboard_spec: {
          form_factor: "ATX",
          socket: "AM5",
          chipset: "B650",
          ram_interface: "DDR5",
          ram_slot: 4,
        },
        mainboard_power: [{ type: "ATX Main 20 + 4 pin", count: 1 }],
        mainboard_pcie: [
          { controller: "CPU", version: 4, width: "x16", count: 2 },
          { controller: "Chipset", version: 3, width: "x1", count: 1 },
        ],
        mainboard_storage: [
          { form_factor: "SATA", count: 6 },
          { form_factor: "M.2 PCIe", count: 4 },
        ],
        mainboard_usb: [
          { generation: "2.0", connector: "Type-A", count: 2 },
          { generation: "3.0", connector: "Type-A", count: 1 },
          { generation: "3.1", connector: "Type-C", count: 1 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "Unknown", count: 1 },
          { type: "AIO Pump", connector: "Unknown", count: 1 },
          { type: "Chassis", connector: "Unknown", count: 5 },
        ],
        external_ports: [
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.1 Type-A", count: 7 },
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 1 },
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Display", name: "DisplayPort 1.4", count: 1 },
          { type: "Interaction", name: "Clear CMOS Button", count: 1 },
          { type: "Interaction", name: "Flash BIOS Button", count: 1 },
          { type: "Audio", name: "Optical S/PDIF", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "mainboard_power",
        reason: "the pins of the CPU connector are not stated",
        value: "2x Power Connector(CPU_PWR)",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("reads the named slots and the separate connector keys", () => {
    const { parts, issues, unread } = mainboard({
      Model: "\n    PRO Z690-P WIFI        ",
      Processor:
        "Support Intel® Core™ 14th/ 13th/ 12th Gen Processors, Intel® Pentium® Gold and Celeron® Processors 1\n    Processor socket LGA1700\n    Please go to msi.com to get the newest support status as new processors are\n    released.\n    See supported\n    processors",
      Chipset: "Intel® Z690 Chipset",
      Memory: "4x DDR5 memory slots, support up to 192GB 1",
      "Expansion Slot":
        "4x PCIe x16 slots\n    PCI_E1 (From CPU)\n    Support up to PCIe 5.0 x16\n    PCI_E2 & PCI_E3 (From Z690 chipset)\n    Support up to PCIe 3.0 x1\n    PCI_E4 (From Z690 chipset)\n    Support up to PCIe 3.0 x4\n    2x PCIe x1 slots\n    PCI_E5 & PCI_E6 (From Z690 chipset)\n    Support up to PCIe 3.0 x1",
      "Onboard Graphics":
        "1x HDMI™ 1.4 with HDR port, supporting a maximum\n    resolution of 4K 30Hz 12\n    1x DisplayPort 1.4 port, supporting a maximum resolution\n    of 4K 60Hz 12\n    Available only on processors featuring integrated graphics.\n    Graphics specifications may vary depending on the CPU installed.",
      "SATA Ports": "4x SATA 6Gb/s ports (From Z690 chipset)",
      "M.2 SSD Slot":
        "2x M.2 slots (Key M)\n    M2_1 slot (From CPU)\n    Supports PCIe 4.0 x4\n    Supports 2242/ 2260/ 2280/ 22110 storage devices\n    M2_2 slot (From Z690 chipset)\n    Supports PCIe 4.0 x4\n    Supports SATA 6Gb/s\n    Supports 2242/ 2260/ 2280 storage devices\n    Supports Intel® Optane™ Memory",
      LAN: "1x Realtek® RTL8125BG 2.5Gbps LAN controller",
      "Power Connectors":
        "1x 24-pin ATX main power connector\n    1x 8-pin ATX 12V power connector\n    1x 4-pin ATX 12V power connector",
      "Internal USB\n                Connectors":
        "2x USB 3.2 Gen 1 5Gbps connectors\n    Supports additional 4 USB 3.2 Gen 1 5Gbps ports\n    2x USB 2.0 connectors\n    Supports additional 4 USB 2.0 ports",
      "Fan Connectors":
        "1x 4-pin CPU fan connector\n    1x 4-pin water-pump fan connector\n    4x 4-pin system fan connectors",
      Dimensions: "ATX Form Factor\n    12 in. x 9.6 in. (30.5 cm x 24.4 cm)",
      "Back panel ports":
        "Keyboard / Mouse\n    DisplayPort\n    LAN port\n    Wi-Fi / Bluetooth\n    Audio connectors\n    USB 2.0\n    HDMI™\n    USB 3.2 Gen 1 5Gbps Type-A\n    USB 3.2 Gen 2x2 20Gbps Type-C",
    });

    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "MSI PRO Z690-P WIFI",
        code_name: "PRO Z690-P WIFI",
        series: "PRO",
        brand: "MSI",
        mainboard_spec: {
          form_factor: "ATX",
          socket: "LGA1700",
          chipset: "Z690",
          ram_interface: "DDR5",
          ram_slot: 4,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
          { type: "ATX 12V 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 5, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x16", count: 3 },
          { controller: "Chipset", version: 3, width: "x1", count: 2 },
        ],
        mainboard_storage: [
          { form_factor: "SATA", count: 4 },
          { form_factor: "M.2 PCIe", count: 2 },
        ],
        mainboard_usb: [
          { generation: "3.0", connector: "Type-A", count: 2 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "AIO Pump", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 4 },
        ],
        external_ports: [
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Display", name: "HDMI 1.4 Type A, Standard", count: 1 },
          { type: "Display", name: "DisplayPort 1.4", count: 1 },
          { type: "Peripheral", name: "Dual PS/2", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      { field: "external_ports", reason: "the USB ports of the back panel are not counted" },
    ]);
    expect(unread).toEqual([]);
  });

  it("reads the ports of each USB controller", () => {
    const { parts, issues, unread } = mainboard({
      Model: "\n    MPG X570S EDGE MAX WIFI        ",
      Processor:
        "Supports AMD Ryzen™ 5000 Series, 5000 G-Series, 4000 G-Series, 3000 Series, 3000 G-Series, 2000 Series and 2000 G-Series desktop processors1\n    Supports Socket AM4\n    Please go to msi.com to get the newest support status as new processors are released.\n    See supported processors",
      Chipset: "AMD X570 Chipset",
      Memory: "4x DDR4 memory slots, support up to 128GB",
      "Expansion Slots":
        "Supports PCIe 4.0 / PCIe 3.0\n    PCIe 4.0 is available only on AMD Ryzen™ 5000 Series and 3000 Series desktop processors\n    1x PCIe x16 slot (From processor)\n    PCI_E1 supports x16 for AMD Ryzen™ 5000 Series,5000 G-Series, 4000 G-Series, 3000 Series and 2000 Series desktop processors\n    PCI_E1 supports x8 for AMD Ryzen™ 2000 G-Series and 3000 G-Series desktop processors\n    2x PCIe x16 slots (From X570 chipset)\n    PCI_E3 supports x4\n    PCI_E4 supports 3.0 x1 only\n    1x PCIe 3.0 x1 slot (From X570 chipset)",
      "Onboard Graphics":
        "1x HDMI™ 2.1 with HDR port, supports a maximum resolution of 4K 60Hz1/ 2\n    Available only on processors featuring integrated graphics.\n    Graphics specifications may vary depending on the processor installed.",
      Storage:
        "6x SATA 6Gb/s ports (From X570 chipset)1\n    3x M.2 slots (Key M)\n    Supports PCIe 4.0 / PCIe 3.0\n    PCIe 4.0 is available only on AMD Ryzen™ 5000 Series and 3000 Series desktop processors\n    Support SATA 6Gbps\n    M2_1 (From processor)\n    Supports 2242/ 2260/ 2280/ 22110 storage devices\n    M2_2 (From X570 chipset)\n    Supports 2242/ 2260/ 2280 storage devices\n    M2_31 (From X570 chipset)\n    Supports 2242/ 2260/ 2280 storage devices\n    SATA5 and SATA6 will be unavailable when installing M.2 PCIe SSD in the M2_3 slot.",
      USB: "AMD X570 Chipset\n    1x USB 3.2 Gen 2 10Gbps Type-C internal connector\n    4x USB 3.2 Gen 1 5Gbps ports are available through internal USB connectors\n    2x USB 2.0 ports on the back panel\n    Asmedia® 1074 Chipset\n    4x USB 3.2 Gen 1 5Gbps Type-A ports on the back panel\n    GL850G Hub\n    4x USB 2.0 ports are available through the internal USB connectors\n    AMD Processor\n    4x USB 3.2 Gen 2 10Gbps ports (3 Type-A ports and 1 Type-C port on the back panel)",
      LAN: "1x Realtek® RTL8125B 2.5 Gbps LAN controller",
      "Internal connectors":
        "1x 24-pin ATX main power connector\n    1x 8-pin ATX 12V power connector\n    1x 4-pin ATX 12V power connector\n    6x SATA 6Gb/s connectors\n    3x M.2 slots (M-Key)\n    2x USB 2.0 connectors (support additional 4 USB ports)\n    2x USB 3.2 Gen 1 5Gbps connectors (support additional 4 USB ports)\n    1x USB 3.2 Gen 2 10Gbps Type-C connector\n    1x 4-pin CPU fan connector\n    1x 4-pin water-pump connector\n    6x 4-pin system fan connectors\n    1x Front panel audio connector\n    2x System panel connectors\n    1x TPM module connector\n    1x Chassis Intrusion connector\n    1x 2-pin Thermal sensors connector\n    1x Tuning Controller connector",
      "Back panel ports":
        "Clear CMOS Button\n    Keyboard / Mouse\n    USB 3.2 Gen 2 10Gbps Type-A\n    2.5G LAN\n    Audio Connectors\n    Flash BIOS Button\n    USB 2.0\n    HDMI™\n    USB 3.2 Gen 1 5Gbps Type-A\n    Wi-Fi / Bluetooth\n    USB 3.2 Gen 2 10Gbps Type-A/C\n    Optical S/PDIF Out",
      Dimensions: "ATX Form Factor\n    12 in. x 9.6 in. (30.5 cm x 24.4 cm)",
    });

    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "MSI MPG X570S EDGE MAX WIFI",
        code_name: "MPG X570S EDGE MAX WIFI",
        series: "MPG",
        brand: "MSI",
        mainboard_spec: {
          form_factor: "ATX",
          socket: "AM4",
          chipset: "X570",
          ram_interface: "DDR4",
          ram_slot: 4,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
          { type: "ATX 12V 4 pin", count: 1 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 4, width: "x16", count: 1 },
          { controller: "Chipset", version: 4, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x16", count: 1 },
          { controller: "Chipset", version: 3, width: "x1", count: 1 },
        ],
        mainboard_storage: [
          { form_factor: "SATA", count: 6 },
          { form_factor: "M.2 PCIe", count: 3 },
        ],
        mainboard_usb: [
          { generation: "2.0", connector: "Type-A", count: 2 },
          { generation: "3.0", connector: "Type-A", count: 2 },
          { generation: "3.1", connector: "Type-C", count: 1 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "AIO Pump", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 6 },
        ],
        external_ports: [
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
          { type: "Peripheral", name: "USB 3.1 Type-A", count: 3 },
          { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Interaction", name: "Clear CMOS Button", count: 1 },
          { type: "Peripheral", name: "Dual PS/2", count: 1 },
          { type: "Interaction", name: "Flash BIOS Button", count: 1 },
          { type: "Audio", name: "Optical S/PDIF", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reads slots named in brackets and ports split between the back and the headers", () => {
    const { parts, issues, unread } = mainboard({
      Model: "\n    MEG X570S UNIFY-X MAX        ",
      CPU: "Supports AMD Ryzen™ 5000 Series, 5000 G-Series 4000\n    G-Series, 3000 Series, 3000 G-Series, 2000 Series and 2000\n    G-Series desktop processors 1\n    Supports Socket AM4\n    Please refer www.msi.com for more information on compatible memory.\n    See supported processors",
      Chipset: "AMD X570 Chipset",
      Memory: "2x DDR4 memory slots, support up to 64GB",
      "Expansion Slots":
        "Supports PCIe 4.0 / PCIe 3.0\n    PCIe 4.0 is available only on AMD Ryzen™ 5000 Series and 3000 Series desktop processors\n    2x PCIe x16 slots (PCI_E1 from processor, PCI_E2 from X570 chipset) 1\n    Support x16/ x8 for AMD Ryzen™ 5000 Series, 5000 G-Series, 4000 G-Series, 3000 Series and 2000 Series desktop processors\n    Support x8/ x8 for AMD Ryzen™ 2000 G-Series and 3000 G-Series desktop processors\n    PCI_E1~2, M2_3~6 and SATA5~6 share the same bandwidth. Please see the\n    page 32 for more details.",
      LAN: "1x Realtek® RTL8125B 2.5 Gbps LAN controller",
      Storage:
        "6x SATA 6Gb/s ports (From X570 chipset) 1\n    6x M.2 slots (Key M)\n    Supports PCIe 4.0 / PCIe 3.0\n    PCIe 4.0 is available only on AMD Ryzen™ 5000 Series and 3000 Series desktop processors\n    M2_1 (From processor)\n    Supports SATA 6Gb/s and PCIe M.2 2260/ 2280 storage devices\n    M2_2 (From X570 chipset)\n    Supports PCIe M.2 2280/ 22110 storage devices\n    M2_3 1 (From processor)\n    Supports PCIe M.2 2280/ 22110 storage devices\n    M2_4 1 (From processor)\n    Supports PCIe M.2 2260/ 2280 storage devices\n    M2_5 1 (From X570 chipset)\n    Supports PCIe M.2 2280/ 22110 storage devices\n    M2_6 1 (From X570 chipset)\n    Supports SATA 6Gb/s and PCIe M.2 2280/ 22110 storage devices\n    PCI_E1~2, M2_3~6 and SATA5~6 share the same bandwidth. Please see the\n    page 32 for more details.",
      USB: "AMD® Processor\n    3x USB 3.2 Gen 2 10Gbps Type-A ports on the back panel\n    1x USB 2.0 Type-A port on the back panel\n    AMD X570 Chipset\n    1x USB 3.2 Gen 2 10Gbps Type-C internal connector\n    4x USB 3.2 Gen 1 5Gbps ports available through\n    internal connectors\n    2x USB 2.0 Type-A ports on the back panell\n    Asmedia® 3241 Chipset\n    1x USB 3.2 Gen 2x2 20Gbps Type-C port on the back panel\n    Asmedia® 1074 Chipset\n    4x USB 3.2 Gen 1 5Gbps Type-A port on the back panel\n    Hub-GL850G\n    7x USB 2.0 ports (3 Type-A ports on the back panel, 4\n    ports through the internal USB 2.0 connectors)",
      "Internal connectors":
        "1x 24-pin ATX main power connector\n    2x 8-pin ATX 12V power connector\n    6x SATA 6Gb/s connectors\n    6x M.2 slots (M-Key)\n    1x USB 3.2 Gen 2 10Gbps Type-C port\n    2x USB 3.2 Gen 1 5Gbps connector (supports additional 4 USB 3.2 Gen 1 5Gbps ports)\n    2x USB 2.0 connectors (supports additional 4 USB 2.0 ports)\n    1x 4-pin CPU fan connector\n    1x 4-pin water-pump fan connector\n    6x 4-pin system fan connectors\n    1x Front panel audio connector\n    2x System panel connectors\n    1x Chassis Intrusion connector\n    1x TPM module connector\n    2x 2-pin Thermal Sensors connectors\n    1x Water Flow Meter connector\n    1x Tuning Controller connector",
      "Back panel ports":
        "Clear CMOS Button\n    USB 2.0>\n    USB 3.2 Gen 1 5Gbps (Type-A)\n    USB 2.0\n    2.5G LAN\n    HD Audio Connectors\n    Flash BIOS Button\n    USB 3.2 Gen 2 10Gbps (Type-A)\n    USB 3.2 Gen 2 10Gbps (Type-A)\n    USB 3.2 Gen 2x2 20Gbps (Type-C)\n    Optical S/PDIF-Out",
      "Form Factor": "ATX Form Factor\n    12 in. x 9.6 in. (30.5 cm x 24.4 cm)",
    });

    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "MSI MEG X570S UNIFY-X MAX",
        code_name: "MEG X570S UNIFY-X MAX",
        series: "MEG",
        brand: "MSI",
        mainboard_spec: {
          form_factor: "ATX",
          socket: "AM4",
          chipset: "X570",
          ram_interface: "DDR4",
          ram_slot: 2,
        },
        mainboard_power: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
        ],
        mainboard_pcie: [
          { controller: "CPU", version: 4, width: "x16", count: 1 },
          { controller: "Chipset", version: 4, width: "x16", count: 1 },
        ],
        mainboard_storage: [
          { form_factor: "SATA", count: 6 },
          { form_factor: "M.2 PCIe", count: 6 },
        ],
        mainboard_usb: [
          { generation: "3.1", connector: "Type-C", count: 1 },
          { generation: "3.0", connector: "Type-A", count: 2 },
          { generation: "2.0", connector: "Type-A", count: 2 },
        ],
        mainboard_fan: [
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "AIO Pump", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 6 },
        ],
        external_ports: [
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Peripheral", name: "USB 3.1 Type-A", count: 3 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 6 },
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
          { type: "Interaction", name: "Clear CMOS Button", count: 1 },
          { type: "Interaction", name: "Flash BIOS Button", count: 1 },
          { type: "Audio", name: "Optical S/PDIF", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("keeps only the identity of a page with the specifications of another board", () => {
    const { parts, issues, unread } = mainboard({
      Model: "\n    MEG X670E GODLIKE        ",
      Processor:
        "Supports 12th Gen Intel® Core™ Processors, Pentium® Gold and Celeron® Processors 1\n    Processor socket LGA1700\n    Please go to www.msi.com to get the newest support status as new processors are released.\n    See supported processors",
      Chipset: "Intel® Z690 Chipset",
      USB: "Intel® Z690 Chipset\n    2x USB 3.2 Gen 2x2 20Gbps Type-C internal connectors\n    4x USB 3.2 Gen 2 10Gbps ports on the back panel\n    Hub-GL3590\n    4x USB 3.2 Gen 2 10Gbps ports on the back panel\n    ASM1074\n    4x USB 3.2 Gen 1 5Gbps ports through internal USB connectors\n    Hub-GL850G\n    4x USB 2.0 ports through internal USB connectors",
      LAN: "1x Aquantia® AQC113CS 10Gbps LAN controller\n    1x Intel® I225-V 2.5Gbps LAN controller",
    });

    expect(parts).toEqual([
      {
        part: "mainboard",
        name: "MSI MEG X670E GODLIKE",
        code_name: "MEG X670E GODLIKE",
        series: "MEG",
        brand: "MSI",
      },
    ]);
    expect(issues).toEqual([
      { field: "mainboard_spec", reason: "the page has the specifications of another board" },
    ]);
    expect(unread).toEqual([]);
  });
});
