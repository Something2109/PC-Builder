import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import Case from "./case";
import Cooler from "./cooler";
import GraphicCard from "./graphic-card";
import PSU from "./psu";
import RAM from "./ram";
import SSD from "./ssd";

const map = (source: MapperSource, raw: Record<string, unknown>) =>
  mapRecord("Gigabyte", source, raw);

describe("Gigabyte graphic cards", () => {
  it("maps a card, whose part number is in the url, with its revision", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-N407TEAGLE-OC-12GD-rev-20",
      Model: "GeForce RTX™ 4070 Ti EAGLE OC 12G (rev. 2.0)",
      "Graphics Processing": "GeForce RTX™ 4070 Ti",
      "Core Clock": "2625 MHz (Reference Card: 2610 MHz)",
      "Memory Clock": "21 Gbps",
      "Memory Size": "12 GB",
      "Memory Type": "GDDR6X",
      "Memory Bus": "192 bit",
      "Card Bus": "PCI-E 4.0",
      "Card size": "L=261 W=126 H=50 mm",
      "PCB Form": "ATX",
      "Recommended PSU": "750W",
      "Power Connectors": "16 pin *1",
      Output: "DisplayPort 1.4a *3<br>\nHDMI 2.1a *1",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte GeForce RTX 4070 Ti EAGLE OC 12G (rev. 2.0)",
        code_name: "GV-N407TEAGLE-OC-12GD (rev. 2.0)",
        series: "EAGLE",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-N407TEAGLE-OC-12GD-rev-20",
        gpu_performance: { boost_frequency: 2.625 },
        gpu_memory: { type: "GDDR6X", speed: 21000, capacity: 12, bus_width: 192 },
        graphic_card_spec: {
          width: 126,
          length: 261,
          height: 50,
          pcie: 4,
          minimum_psu: 750,
          power_connector: "12VHPWR",
          power_connector_count: 1,
        },
        graphic_card_external_port: [
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
          { type: "HDMI", name: "HDMI 2.1a Type A, Standard", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reads a single clock as the boost one", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-N407TSAI-TOP-16GD",
      Model: "GeForce RTX™ 4070 Ti SUPER AI TOP 16G",
      "Graphics Processing": "GeForce RTX™ 4070 Ti SUPER",
      "Core Clock": "2610 MHz",
      "Memory Clock": "21 Gbps",
      "Memory Size": "16 GB",
      "Memory Type": "GDDR6X",
      "Memory Bus": "256 bit",
      "Card Bus": "PCI-E 4.0",
      "Card size": "L=260 W=111 H=40 mm",
      "PCB Form": "ATX",
      "Recommended PSU": "750W",
      "Power Connectors": "16 pin *1",
      Output: "DisplayPort 1.4a *3<br>\nHDMI 2.1a *1",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte GeForce RTX 4070 Ti SUPER AI TOP 16G GV-N407TSAI-TOP-16GD",
        code_name: "GV-N407TSAI-TOP-16GD",
        series: "AI TOP",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-N407TSAI-TOP-16GD",
        gpu_performance: { boost_frequency: 2.61 },
        gpu_memory: { type: "GDDR6X", speed: 21000, capacity: 16, bus_width: 256 },
        graphic_card_spec: {
          width: 111,
          length: 260,
          height: 40,
          pcie: 4,
          minimum_psu: 750,
          power_connector: "12VHPWR",
          power_connector_count: 1,
        },
        graphic_card_external_port: [
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
          { type: "HDMI", name: "HDMI 2.1a Type A, Standard", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("takes the highest mode, and the most ports of the VR and standard ones", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-N1080AORUS-X11-8GD",
      Model: "AORUS GeForce® GTX 1080 Xtreme Edition 8G 11Gbps",
      "Graphics Processing": "GeForce® GTX 1080",
      "I/O": "Standard mode (Dual-link DVI-D*1, DP1.4*3, HDMI 2.0b*1)<br>\nVR mode (DP*3, HDMI*3)",
      "Core Clock":
        "Boost: 1936 MHz / Base: 1784 MHz in OC mode<br>Boost: 1898 MHz / Base: 1759 MHz in Gaming mode",
      "Process Technology": "16 nm",
      "Memory Clock": "11010 MHz",
      "Memory Size": "8 GB",
      "Memory Type": "GDDR5X",
      "Memory Bus": "256 bit",
      "Card Bus": "PCI-E 3.0 x 16",
      "Card size": "H=55 L=293 W=142 mm",
      "PCB Form": "ATX",
      "Recommended PSU": "500W ( WITH TWO 8-Pin EXTERNAL POWER CONNECTOR)",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte AORUS GeForce GTX 1080 Xtreme Edition 8G 11Gbps GV-N1080AORUS-X11-8GD",
        code_name: "GV-N1080AORUS-X11-8GD",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-N1080AORUS-X11-8GD",
        gpu_performance: { base_frequency: 1.784, boost_frequency: 1.936 },
        gpu_memory: { type: "GDDR5X", speed: 11010, capacity: 8, bus_width: 256 },
        graphic_card_spec: {
          width: 142,
          length: 293,
          height: 55,
          pcie: 3,
          minimum_psu: 500,
          power_connector: "PCIe 6 + 2 pin",
          power_connector_count: 2,
        },
        graphic_card_external_port: [
          { type: "DVI", name: "DVI-D", count: 1 },
          { type: "DisplayPort", name: "DisplayPort 1.4", count: 3 },
          { type: "HDMI", name: "HDMI 2.0b Type A, Standard", count: 3 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reports the mixed power connectors, and ignores the game clock", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-R57XTGAMING-OC-8GD-rev-20",
      Model: "Radeon™ RX 5700 XT GAMING OC 8G (rev. 2.0)",
      "Graphics Processing": "Radeon™ RX 5700 XT",
      "Core Clock":
        "Boost Clock* : up to 1905 MHz<br>Game Clock* : up to 1795 MHz (Reference card: 1755 MHz)<br>Base Clock : 1650 MHz (Reference card: 1605 MHz)",
      "Process Technology": "7 nm",
      "Memory Clock": "14000 MHz",
      "Memory Size": "8 GB",
      "Memory Type": "GDDR6",
      "Memory Bus": "256 bit",
      "Memory Bandwidth (GB/sec)": "448 GB/s",
      "Card Bus": "PCI-E 4.0 x 16",
      "Card size": "L=279.85 W=114.35 H=49.55 mm",
      "PCB Form": "ATX",
      "Recommended PSU": "600W",
      "Power Connectors": "8 Pin*1, 6Pin*1",
      Output: "DisplayPort 1.4 *3<br>\nHDMI 2.0b *1<br>",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte Radeon RX 5700 XT GAMING OC 8G (rev. 2.0)",
        code_name: "GV-R57XTGAMING-OC-8GD (rev. 2.0)",
        series: "GAMING",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-R57XTGAMING-OC-8GD-rev-20",
        gpu_performance: { base_frequency: 1.65, boost_frequency: 1.905 },
        gpu_memory: { type: "GDDR6", speed: 14000, capacity: 8, bandwidth: 448, bus_width: 256 },
        graphic_card_spec: {
          width: 114.35,
          length: 279.85,
          height: 49.55,
          pcie: 4,
          minimum_psu: 600,
        },
        graphic_card_external_port: [
          { type: "DisplayPort", name: "DisplayPort 1.4", count: 3 },
          { type: "HDMI", name: "HDMI 2.0b Type A, Standard", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "graphic_card_spec.power_connector",
        reason: "mixed connectors",
        value: "8 Pin*1, 6Pin*1",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("skips the connectors by adapter or without a count of the old forms", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-N26UD-896M-rev-20",
      Model: "GV-N26UD-896M (rev. 2.0)",
      "Graphics Processing": "GeForce GTX 260",
      "I/O":
        "HDMI*1 <br>\r\nDisplayPort* (by adapter)<br>\r\n\r\nmini HDMI*<br>\r\n\r\nmini DisplayPort*<br>\r\n\r\nDVI-I*1<br>\r\n\r\nDVI-D*<br>\r\n\r\nD-sub*1<br>",
      "Core Clock": "518 MHz",
      "Memory Clock": "2016 MHz",
      "Memory Size": "896 MB",
      "Memory Type": "GDDR3",
      "Memory Bus": "448 bit",
      "Card Bus": "PCI-E 2.0",
      "Card size": "H42 mm x L278 mm x W126 mm",
      "PCB Form": "ATX",
      "Recommended PSU":
        "Minimum 500W or greater system power supply \r\nwith two 6-pin external power connectors",
      "Analog max resolution": "2048 x 1536",
      "Shader Clock": "1076 MHz",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte GV-N26UD-896M (rev. 2.0)",
        code_name: "GV-N26UD-896M (rev. 2.0)",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-N26UD-896M-rev-20",
        gpu_performance: { boost_frequency: 0.518 },
        gpu_memory: { type: "GDDR3", speed: 2016, capacity: 0.875, bus_width: 448 },
        graphic_card_spec: {
          width: 126,
          length: 278,
          height: 42,
          pcie: 2,
          minimum_psu: 500,
          power_connector: "PCIe 6 pin",
          power_connector_count: 2,
        },
        graphic_card_external_port: [
          { type: "DVI", name: "DVI-I", count: 1 },
          { type: "VGA", name: "VGA", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      { field: "graphic_card_external_port", reason: "no version", value: "HDMI x1" },
    ]);
    expect(unread).toEqual([]);
  });

  it("keeps the memory on board of an old card, with the PCIe version of its chip", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-NX62TC256D8",
      Model: "GV-NX62TC256D8",
      "Graphics Processing": "GeForce 6200 with TurboCache",
      "Core Clock": "N/A",
      "Memory Clock": "N/A",
      "Memory Size": "256 MB (128MB on board)",
      "Memory Type": "DDR 16Mx16",
      "Memory Bus": "N/A",
      "Card Bus": "PCI-E",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte GV-NX62TC256D8",
        code_name: "GV-NX62TC256D8",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-NX62TC256D8",
        graphic_card_spec: { pcie: 1 },
        gpu_memory: { type: "DDR SGRAM", capacity: 0.125 },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "graphic_card_spec.pcie",
        reason: "no PCIe version, taken from the chip",
        value: "GeForce 6200 with TurboCache",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it.each([
    ["AGP", "Radeon X1550"],
    ["PCI-E", "Radeon HD 3850"],
    ["PCI-E", "GeForce 8600 GT"],
  ])("does not guess the version of %s on a %s", (bus, gpu) => {
    const { parts, issues } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-TEST",
      Model: "GV-TEST",
      "Graphics Processing": gpu,
      "Card Bus": bus,
    });

    expect(parts[0]).not.toHaveProperty("graphic_card_spec");
    expect(issues).toEqual([
      { field: "graphic_card_spec.pcie", reason: "no PCIe version", value: bus },
    ]);
  });

  it("reports the clocks swapped by the source", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GV-N980WAOC-4GD",
      Model: "GV-N980WAOC-4GD",
      "Graphics Processing": "GeForce® GTX 980",
      "I/O": "Dual-link DVI-I / DVI-D / DisplayPort*3 / HDMI",
      "Core Clock":
        "Boost: 1253 MHz / Base: 1354 MHz in OC Mode<br>Boost: 1329 MHz / Base: 1228 MHz in Gaming mode",
      "Process Technology": "28 nm",
      "Memory Clock": "7Gbps",
      "Memory Size": "4 GB",
      "Memory Type": "GDDR5",
      "Memory Bus": "256 bit",
      "Card Bus": "PCI-E 3.0",
      "Card size": "H=37 L=272 W=113 mm",
      "PCB Form": "ATX",
      "Recommended PSU": "600W(with two 8-pin external power connectors)",
      "Analog max resolution": "2048 x 1536",
    });

    expect(parts).toEqual([
      {
        part: "graphic_card",
        name: "Gigabyte GV-N980WAOC-4GD",
        code_name: "GV-N980WAOC-4GD",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Graphics-Card/GV-N980WAOC-4GD",
        gpu_memory: { type: "GDDR5", speed: 7000, capacity: 4, bus_width: 256 },
        graphic_card_spec: {
          width: 113,
          length: 272,
          height: 37,
          pcie: 3,
          minimum_psu: 600,
          power_connector: "PCIe 6 + 2 pin",
          power_connector_count: 2,
        },
        graphic_card_external_port: [
          { type: "DVI", name: "DVI-I", count: 1 },
          { type: "DVI", name: "DVI-D", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "gpu_performance",
        reason: "base clock above the boost clock",
        value:
          "Boost: 1253 MHz / Base: 1354 MHz in OC Mode\nBoost: 1329 MHz / Base: 1228 MHz in Gaming mode",
      },
      { field: "graphic_card_external_port", reason: "no version", value: "DP x3" },
      { field: "graphic_card_external_port", reason: "no version", value: "HDMI x1" },
    ]);
    expect(unread).toEqual([]);
  });

  it("maps the SLI bridges as accessories", () => {
    const { parts, issues, unread } = map(GraphicCard, {
      url: "https://www.gigabyte.com/Graphics-Card/GC-ANVLINK",
      Model: "AORUS GeForce RTX NVLINK™ BRIDGE FOR 30 SERIES",
    });

    expect(parts).toMatchObject([
      { part: "accessory", code_name: "GC-ANVLINK", accessory_spec: { type: "GPU Bridge" } },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("Gigabyte cases", () => {
  it("maps a tower with one row for each fan and radiator size", () => {
    const { parts, issues, unread } = map(Case, {
      url: "https://www.gigabyte.com/PC-Case/GB-AC300G",
      Model: "AORUS C300 GLASS",
      "Case Form Factor": "Mid Tower",
      "M/B Type": "mini-ITX/m-ATX/ATX",
      Dimensions: "H= 469 W= 211 D= 458mm (Within ± 1% error)",
      "Expansion slots": "7 or 2 (Requires PCIE Riser Cable)",
      '5.25" Drive Bays': "None",
      "3.5“/2.5” Drive Bays": "2",
      '2.5" Drive Bays': "3(Behind the MB tray)",
      "I/O Panel":
        "HDMI x1<br>\nUSB 3.1 Gen2 Type-C x1 <br>\nUSB 3.0 x2<br>\nAudio In  & Out (Supports AC97 / HD Audio)",
      "Fan Support":
        '"Front : 120mm x3 / 140mm x2<br>\nTop : 120mm x2 / 140mm x2<br>\nRear : 120mm x1<br>\n(Pre-installed: Rear 120mm x 1, Front 120mm x 1)',
      "Radiator Support": "Front : 360mm / 280mm / 240mm<br>\nRear : 120mm",
      "Power Supply Type": "Standard ATX (Not included)",
      "Maximum Compatibility": "CPU Height : 170mm<br>\nGPU Length : 400mm<br>\nPSU Length : 180mm",
      "Vertical GPU Mount": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "Gigabyte AORUS C300 GLASS GB-AC300G",
        code_name: "GB-AC300G",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/PC-Case/GB-AC300G",
        case_spec: {
          form_factor: "Mid-Tower",
          width: 211,
          length: 458,
          height: 469,
          expansion_slot: 7,
          max_cooler_height: 170,
          max_psu_length: 180,
          max_graphic_card_length: 400,
        },
        case_mainboard_support: [
          { form_factor: "Mini-ITX" },
          { form_factor: "microATX" },
          { form_factor: "ATX" },
        ],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 3 },
          { case_side: "Front", form_factor: "140", count: 2 },
          { case_side: "Top", form_factor: "120", count: 2 },
          { case_side: "Top", form_factor: "140", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ],
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
          { place: "Drive Bay", form_factor: "2.5", count: 3 },
        ],
        case_radiator_support: [
          { case_side: "Front", form_factor: "360" },
          { case_side: "Front", form_factor: "280" },
          { case_side: "Front", form_factor: "240" },
          { case_side: "Rear", form_factor: "120" },
        ],
        case_psu_support: [{ psu_support: "ATX PS/2" }],
        external_ports: [
          { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
        ],
      },
    ]);
    expect(issues).toEqual([
      { field: "external_ports", reason: "HDMI without a version", value: "HDMI x1" },
      { field: "external_ports", reason: "audio jacks not detailed", value: "Audio In & Out" },
    ]);
    expect(unread).toEqual([]);
  });

  it("reads the graphic card length named VGA on some pages, and leaves out a missing one", () => {
    const spec = (compatibility: string) =>
      map(Case, {
        url: "https://www.gigabyte.com/PC-Case/GB-AC500G",
        Model: "AORUS C500 GLASS",
        "Maximum Compatibility": compatibility,
      }).parts[0].case_spec;

    expect(
      spec("CPU Height : 170mm\u000b<br>\nVGA Length : 430mm<br>\u000b\nPSU Length : 220mm<br>")
    ).toEqual({ max_cooler_height: 170, max_graphic_card_length: 430, max_psu_length: 220 });
    expect(spec("CPU Height : 170mm<br>\nPSU Length : 220mm")).toEqual({
      max_cooler_height: 170,
      max_psu_length: 220,
    });
  });

  it("reports the sizes and positions without a final name", () => {
    const { parts, issues, unread } = map(Case, {
      url: "https://www.gigabyte.com/PC-Case/GIGABYTE-HORUS-AX1",
      Model: "GIGABYTE HORUS AX1",
      "Case Form Factor": "XL-ATX/ATX/Micro ATX/Mini-ITX",
      Dimensions: "232 x 510 x 530 mm",
      "I/O Panel": "USB3.0 x 2+USB 2.0 x 4 + HD AUDIO",
      "Fan Support":
        "Font: 2x12cm/2x14cm/1x23cm( Standard: 2x14cm) <br>\nBack: 1x12cm/1x14cm(Standard:1x14cm) <br>\nTop: 2x12cm/2x14cm(Standard:2x14cm) <br>\nBottom: 1x12cm/1x14cm. Internal:2x12cm    <br>Side(AX-1 only):4x14cm/1x23cm(Standard:1x23cm)",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "Gigabyte HORUS AX1",
        code_name: "GIGABYTE HORUS AX1",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/PC-Case/GIGABYTE-HORUS-AX1",
        case_spec: { width: 232 },
        case_mainboard_support: [
          { form_factor: "ATX" },
          { form_factor: "microATX" },
          { form_factor: "Mini-ITX" },
        ],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 2 },
          { case_side: "Front", form_factor: "140", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
          { case_side: "Rear", form_factor: "140", count: 1 },
          { case_side: "Top", form_factor: "120", count: 2 },
          { case_side: "Top", form_factor: "140", count: 2 },
          { case_side: "Bottom", form_factor: "120", count: 1 },
          { case_side: "Bottom", form_factor: "140", count: 1 },
          { case_side: "Side", form_factor: "140", count: 4 },
        ],
        external_ports: [
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 4 },
        ],
      },
    ]);
    expect(issues).toEqual([
      { field: "case_mainboard_support", reason: "no matching form factor", value: "XL-ATX" },
      {
        field: "case_spec",
        reason: "height and depth in an unknown order",
        value: "232 x 510 x 530 mm",
      },
      { field: "case_fan_support", reason: "no matching side or size", value: "font: 1x23cm" },
      { field: "case_fan_support", reason: "no matching side or size", value: "internal: 2x12cm" },
      { field: "case_fan_support", reason: "no matching side or size", value: "side: 1x23cm" },
      { field: "external_ports", reason: "audio jacks not detailed", value: "HD AUDIO" },
    ]);
    expect(unread).toEqual([]);
  });

  it("keeps every port of a list with several separators", () => {
    const { parts, issues, unread } = map(Case, {
      url: "https://www.gigabyte.com/PC-Case/Luxo-M30",
      Model: "Luxo M30",
      "Case Form Factor": "ATX/Micro ATX",
      Dimensions: "192x430x440mm",
      '5.25" Drive Bays': '5.25" x 3',
      "3.5“/2.5” Drive Bays": '3.5" x 1, 3.5"x 8 (internal)',
      "I/O Panel": "USB 3.0 x 2, USB 2.0 x 2 + HD Audio",
      "Fan Support":
        "Front: 120mm blue LED fan x 1<br>Rear: 120mm fan x 1<br>Top: 120mm fan x2 (optional)",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "Gigabyte Luxo M30",
        code_name: "Luxo M30",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/PC-Case/Luxo-M30",
        case_spec: { width: 192 },
        case_mainboard_support: [{ form_factor: "ATX" }, { form_factor: "microATX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 1 },
          { case_side: "Rear", form_factor: "120", count: 1 },
          { case_side: "Top", form_factor: "120", count: 2 },
        ],
        case_hard_drive_support: [{ place: "Drive Bay", form_factor: "3.5", count: 8 }],
        external_ports: [
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 2.0 Type-A", count: 2 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "case_spec",
        reason: "height and depth in an unknown order",
        value: "192x430x440mm",
      },
      { field: "external_ports", reason: "audio jacks not detailed", value: "HD Audio" },
    ]);
    expect(unread).toEqual([]);
  });

  it("maps an old case whose form factor is the supported boards", () => {
    const { parts, issues, unread } = map(Case, {
      url: "https://www.gigabyte.com/PC-Case/GZ-PD",
      Model: "GZ-PD",
      "Case Form Factor": "Micro ATX / ATX",
      Dimensions: "176 x 410 x 400 mm",
      "Expansion slots": "7",
      '5.25" Drive Bays': '5.25" x 4',
      "3.5“/2.5” Drive Bays": '3.5" x 1 + 4 (internal)',
      "I/O Panel": "2 x USB 1.0 / 1 x Audio Set (MIC and headphone)",
      "Fan Support":
        "Front : 80mm silent fan x1 (Optional)<br/>\nRear: 80mm silent fan x1(Optional)",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "Gigabyte GZ-PD",
        code_name: "GZ-PD",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/PC-Case/GZ-PD",
        case_spec: { width: 176, expansion_slot: 7 },
        case_mainboard_support: [{ form_factor: "microATX" }, { form_factor: "ATX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "80", count: 1 },
          { case_side: "Rear", form_factor: "80", count: 1 },
        ],
        case_hard_drive_support: [{ place: "Drive Bay", form_factor: "3.5", count: 4 }],
        external_ports: [
          { type: "Peripheral", name: "USB 1.0 Type-A", count: 2 },
          { type: "Audio", name: "Mic-In HD Audio Port", count: 1 },
          { type: "Audio", name: "Line-Out HD Audio Port", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "case_spec",
        reason: "height and depth in an unknown order",
        value: "176 x 410 x 400 mm",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("leaves the optional ports out", () => {
    const { parts, issues, unread } = map(Case, {
      url: "https://www.gigabyte.com/PC-Case/GZ-X9",
      Model: "GZ-X9",
      "Case Form Factor": "ATX / Micro ATX",
      Dimensions: "200 x 410 x 494 mm",
      "Expansion slots": "7",
      '5.25" Drive Bays': '5.25" x 4',
      "3.5“/2.5” Drive Bays": '3.5" x 2+5 (internal)',
      "I/O Panel": "2 x USB 2.0 / 1 x IEEE 1394 (Optional) / 1 x HD Audio / 2 x USB 3.0 (Optional)",
      "Fan Support":
        "Front : 120mm silent fan x1 (Optional)<br/>\nRear: 120mm silent fan x1 (Optional)",
    });

    expect(parts).toEqual([
      {
        part: "case",
        name: "Gigabyte GZ-X9",
        code_name: "GZ-X9",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/PC-Case/GZ-X9",
        case_spec: { width: 200, expansion_slot: 7 },
        case_mainboard_support: [{ form_factor: "ATX" }, { form_factor: "microATX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 1 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ],
        case_hard_drive_support: [{ place: "Drive Bay", form_factor: "3.5", count: 5 }],
        external_ports: [{ type: "Peripheral", name: "USB 2.0 Type-A", count: 2 }],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "case_spec",
        reason: "height and depth in an unknown order",
        value: "200 x 410 x 494 mm",
      },
      { field: "external_ports", reason: "optional port", value: "1 x IEEE 1394  optional" },
      { field: "external_ports", reason: "audio jacks not detailed", value: "1 x HD Audio" },
      { field: "external_ports", reason: "optional port", value: "2 x USB 3.0  optional" },
    ]);
    expect(unread).toEqual([]);
  });
});

describe("Gigabyte SSDs", () => {
  it("maps an M.2 drive", () => {
    const { parts, issues, unread } = map(SSD, {
      url: "https://www.gigabyte.com/SSD/AORUS-Gen5-14000-SSD-1TB",
      Model: "AORUS Gen5 14000 SSD 1TB",
      Interface: "PCI-Express 5.0x4, NVMe 2.0",
      "Form Factor": "M.2 2280",
      "Total Capacity": "1000GB",
      NAND: "3D TLC NAND Flash",
      "External DDR Cache": "LPDDR4 2GB",
      "Sequential Read speed": "Up to 13,600 MB/s",
      "Sequential Write speed": "Up to 10,200MB/s",
      Dimension: "80 x 22 x 2.3 mm",
      "Max. Operating Power": "Read : 11.5W; Write : 11.5W",
      Warranty:
        '1. Limited 5-years or 700TBW.<br>\n2. Limited warranty based on 5 years or 700TBW, whichever comes first. (*TBW is evaluated by JEDEC workload standard. )<br>\n<p style="font-size:80%;line-height: 110%;margin-top: 0.2em;">*TBW (Terabyte Written): Terabytes Written is the total amount of data that can be written into a SSD before it is likely to fail.</p><br>\n3. When the usage of an NVME SSD as indicated by the "Percentage Used" (SMART ID: 05) in SMART page of "GIGABYTE SSD toolbox" reaches 100 means out of warranty. (A new unused product will show the number of 0)',
    });

    expect(parts).toEqual([
      {
        part: "ssd",
        name: "Gigabyte AORUS Gen5 14000 SSD 1TB",
        code_name: "AORUS Gen5 14000 SSD 1TB",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/SSD/AORUS-Gen5-14000-SSD-1TB",
        ssd_spec: {
          memory_type: "TLC",
          capacity: 1024,
          tbw: 700,
          form_factor: "M.2 2280",
          interface: "M.2 PCIe",
        },
        storage_performance: { read_speed: 13600, write_speed: 10200 },
        storage_cache: { type: "LPDDR4", capacity: 2048 },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("converts a cache in gigabits", () => {
    const { parts, issues, unread } = map(SSD, {
      url: "https://www.gigabyte.com/SSD/GIGABYTE-M30-SSD-1TB",
      Model: "GIGABYTE M30 SSD 1TB",
      Interface: "PCIe 3.0x4, NVMe 1.3",
      "Form Factor": "M.2 2280",
      "Total Capacity": "1TB",
      NAND: "3D TLC NAND Flash",
      "External DDR Cache": "DDR3L 2Gb",
      "Sequential Read speed": "Up to 3500 MB/s",
      "Sequential Write speed": "Up to 3000 MB/s",
      Dimension: "22 x 2.3 x 80 mm",
      Warranty:
        '<ul>\n<li>1. Limited 5-years or 650TBW.</li>\n<li>2. Limited warranty based on 5 years or 650TBW, whichever comes first. (*TBW is evaluated by JEDEC workload standard. )<br>\n*TBW (Terabyte Written): Terabytes Written is the total amount of data that can be written into a SSD before it is likely to fail.</li>\n<li>3. When the usage of an NVME SSD as indicated by the "Percentage Used" (SMART ID: 05) in SMART page of "GIGABYTE SSD toolbox" reaches 100 means out of warranty. (A new unused product will show the number of 0)</li>\n</ul>',
    });

    expect(parts).toEqual([
      {
        part: "ssd",
        name: "Gigabyte M30 SSD 1TB",
        code_name: "GIGABYTE M30 SSD 1TB",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/SSD/GIGABYTE-M30-SSD-1TB",
        ssd_spec: {
          memory_type: "TLC",
          capacity: 1024,
          tbw: 650,
          form_factor: "M.2 2280",
          interface: "M.2 PCIe",
        },
        storage_performance: { read_speed: 3500, write_speed: 3000 },
        storage_cache: { type: "DDR3", capacity: 256 },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reports the values of one drive of an add-in card", () => {
    const { parts, issues, unread } = map(SSD, {
      url: "https://www.gigabyte.com/SSD/AORUS-RAID-SSD-2TB",
      Model: "AORUS RAID SSD 2TB",
      Interface: "PCI-Express 3.0x8, NVMe 1.3",
      "Form Factor": "PCI Express Card",
      "Total Capacity": "2TB",
      NAND: "High Quality 3D TLC",
      "External DDR Cache": "512MB / per SSD",
      "Sequential Read speed": "Up to 6300 MB/s",
      "Sequential Write speed": "Up to 6000 MB/s",
      Warranty: "Limited 5-years or 700TBW / per SSD",
    });

    expect(parts).toEqual([
      {
        part: "ssd",
        name: "Gigabyte AORUS RAID SSD 2TB",
        code_name: "AORUS RAID SSD 2TB",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/SSD/AORUS-RAID-SSD-2TB",
        ssd_spec: { memory_type: "TLC", capacity: 2048 },
        storage_performance: { read_speed: 6300, write_speed: 6000 },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "ssd_spec.tbw",
        reason: "endurance of one of the drives of the card",
        value: "700TBW / per SSD",
      },
      {
        field: "ssd_spec.form_factor",
        reason: "no matching form factor",
        value: "PCI Express Card",
      },
      {
        field: "ssd_spec.interface",
        reason: "no matching interface",
        value: "PCI-Express 3.0x8, NVMe 1.3",
      },
      {
        field: "storage_cache.capacity",
        reason: "size of one of the drives of the card",
        value: "512MB / per SSD",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("maps the adaptors without storage as accessories", () => {
    const { parts, issues, unread } = map(SSD, {
      url: "https://www.gigabyte.com/SSD/AORUS-Gen5-AIC-Adaptor",
      Model: "AORUS Gen5 AIC Adaptor",
      Interface:
        "PCI Express x16, compatible with PCI Express x16 and x8 slots<br>\n(If the adaptor card is installed in a x8 slot, only the M2_1 and M2_2 connectors can be used.)",
      "Storage Interface":
        "4 x M.2 connectors (Socket 3, M key, type 2260/2280/22110 PCIe x4 SSD support)<br>\nSupport for RAID 0, RAID 1, and RAID 10*<br>\n* Supported RAID levels vary by platform.",
      Dimension: "27.86cm x 13.49 x 1.98 cm",
    });

    expect(parts).toMatchObject([
      {
        part: "accessory",
        name: "Gigabyte AORUS Gen5 AIC Adaptor",
        accessory_spec: { type: "Storage Adapter", interface: "PCIe x16" },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("Gigabyte power supplies", () => {
  it("maps the connectors, except the adapter cable", () => {
    const { parts, issues, unread } = map(PSU, {
      url: "https://www.gigabyte.com/Power-Supply/GP-UD1600PM-PG5",
      Model: "GP-UD1600PM PG5",
      Type: "Intel Form Factor ATX 12V v3.1",
      "Output Capacity": "1600W",
      Dimension: "150 x 190 x 86mm",
      "Fan Type": "140mm Double Ball Bearing fan",
      "80 PLUS": "Platinum",
      "Cable Type": "Flat, All black",
      Connectors:
        "ATX/MB 20+4 Pin x 1 : 610mm*1<br>\nCPU/EPS 4+4 Pin x 2 : 650mm*2<br>\nPCI-E 16 Pin x 2 : 700mm*2<br>\nPCI-E 16 Pin to PCI-E 8 pin x 2 : 700mm*2<br>\nPCI-E 6+2 Pin x 8 : 650mm+150mm*4<br>\nSATA x 16 : 650mm+150mm+150mm+150mm*4<br>\n4 Pin Peripheral x 6 + 4 Pin floppy x 2 : 600mm+150mm+150mm+150mm*2",
    });

    expect(parts).toEqual([
      {
        part: "psu",
        name: "Gigabyte GP-UD1600PM PG5",
        code_name: "GP-UD1600PM PG5",
        series: "UD",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Power-Supply/GP-UD1600PM-PG5",
        psu_spec: {
          wattage: 1600,
          efficiency: "80 PLUS Platinum",
          form_factor: "ATX PS/2",
          width: 150,
          length: 190,
          height: 86,
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "12VHPWR", count: 2 },
          { type: "PCIe 6 + 2 pin", count: 8 },
          { type: "SATA", count: 16 },
          { type: "Molex 4 pin", count: 6 },
          { type: "Floppy Disk 4 pin", count: 2 },
        ],
      },
    ]);
    expect(issues).toEqual([
      {
        field: "psu_connector",
        reason: "no matching connector",
        value: "PCI-E 16 Pin to PCI-E 8 pin x 2",
      },
    ]);
    expect(unread).toEqual([]);
  });

  it("adds the connectors of the cables shared by SATA and Molex", () => {
    const { parts, issues, unread } = map(PSU, {
      url: "https://www.gigabyte.com/Power-Supply/GP-P650SS",
      Model: "GP-P650SS",
      Type: "Intel Form Factor ATX 12V v3.0",
      "Output Capacity": "650W",
      Dimension: "150 x 140 x 86 mm",
      "Fan Type": "120mm Fluid Dynamic Bearing (FDB) fan",
      "80 PLUS": "Silver",
      "Cable Type": "Flat, All black",
      Connectors:
        "ATX/MB 20+4 Pin x 1 : 600mm*1 <br>\nCPU/EPS 4+4 Pin x 2 : 650mm+120mm*1  <br>\nPCI-e 6+2 Pin x 2 : 600mm*2 <br>\nSATA x 3 + 4 Pin Peripheral x 1 : 500mm+120mm+120mm+120mm*1 <br>\nSATA x 2 + 4 Pin Peripheral x 2 : 500mm+120mm+120mm+120mm*1",
    });

    expect(parts).toEqual([
      {
        part: "psu",
        name: "Gigabyte GP-P650SS",
        code_name: "GP-P650SS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Power-Supply/GP-P650SS",
        psu_spec: {
          wattage: 650,
          efficiency: "80 PLUS Silver",
          form_factor: "ATX PS/2",
          width: 150,
          length: 140,
          height: 86,
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "PCIe 6 + 2 pin", count: 2 },
          { type: "SATA", count: 5 },
          { type: "Molex 4 pin", count: 3 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reads the standard size under swapped labels", () => {
    const { parts, issues, unread } = map(PSU, {
      url: "https://www.gigabyte.com/Power-Supply/P650B",
      Model: "P650B",
      Type: "Intel Form Factor ATX 12V v2.31",
      "Output Capacity": "650W",
      Dimension: "D150 x W140 x H86 mm",
      "Fan Type": "120mm Hydraulic Bearing Fan",
      Connectors:
        "ATX/MB 20+4 Pin x 1<br>\nCPU/EPS 4+4 Pin x 1 <br>\nPCI-e 6+2 Pin x 4, SATA x 6<br>\n4 Pin Peripheral x 3 <br>\n4 Pin Floppy x 1",
    });

    expect(parts).toEqual([
      {
        part: "psu",
        name: "Gigabyte P650B",
        code_name: "P650B",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Power-Supply/P650B",
        psu_spec: { wattage: 650, form_factor: "ATX PS/2", width: 150, length: 140, height: 86 },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 1 },
          { type: "PCIe 6 + 2 pin", count: 4 },
          { type: "SATA", count: 6 },
          { type: "Molex 4 pin", count: 3 },
          { type: "Floppy Disk 4 pin", count: 1 },
        ],
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("counts the connectors on the cables when the page only gives their lengths", () => {
    const { parts, issues } = map(PSU, {
      Model: "GP-P750B-PG5",
      Connectors:
        "CPU/EPS 4+4 Pin x 2 : 650+150mm*1<br>\nPCI-e 6+2 Pin x 2 : 600+150mm*1<br>\n" +
        "PCI-e 6+2 Pin x 1 : 600mm*1<br>\nSATA : 500mm+120mm+120mm*2, 500mm*1<br>\n" +
        "Peripheral : 500mm+120mm+120mm*1",
    });

    expect(parts[0].psu_connector).toEqual([
      { type: "ATX 12V 4 + 4 pin", count: 2 },
      { type: "PCIe 6 + 2 pin", count: 3 },
      { type: "SATA", count: 7 },
      { type: "Molex 4 pin", count: 3 },
    ]);
    expect(issues).toEqual([]);
  });

  it("reads the size under the label of the specification pages", () => {
    const { parts, issues, unread } = map(PSU, {
      Model: "GP-UD850GM PG5W",
      Type: "Intel Form Factor ATX 12V v3.0",
      "Output Capacity": "850W",
      Dimensions: "150 x 140 x 86 mm",
      Protections: "OVP/OPP/SCP/UVP/OCP/OTP",
    });

    expect(parts).toMatchObject([{ psu_spec: { width: 150, length: 140, height: 86 } }]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });
});

describe("Gigabyte coolers and fans", () => {
  it("maps a liquid cooler to its radiator, pump, block and fans", () => {
    const { parts, issues, unread } = map(Cooler, {
      url: "https://www.gigabyte.com/CPU-Cooler/AORUS-WATERFORCE-X-II-360",
      Model: "AORUS WATERFORCE X II 360",
      "Radiator & Block":
        "Dimensions : 394 x 119 x 27mm <br>\nPump Dimension : 87.6 x 87.6 x 77.7mm <br>\nRadiator Material : Aluminum <br>\nBlock Material : Copper",
      "CPU Socket": "Intel 115x,1200,1700 <br>\nAMD TR4, AM5, AM4, sTR5",
      Pump: "Speed : 2500~3000 RPM +/-10%",
      Fan: "Spec : 3 x 120mm ARGB Fans <br>\nSpeed : 800~2400 RPM +/-10% <br>\nBearing type : FDB <br>\nAir Flow : 72 CFM <br>\nAir Pressure : 3.15mmH20 <br>\nNoise Level : 12~37.5 dBA",
      Warranty: "6 Years",
    });

    expect(parts).toEqual([
      {
        part: "aio",
        name: "Gigabyte AORUS WATERFORCE X II 360",
        code_name: "AORUS WATERFORCE X II 360",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/CPU-Cooler/AORUS-WATERFORCE-X-II-360",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          count: 3,
          speed: 2400,
          airflow: 72,
          noise: 37.5,
          static_pressure: 3.15,
          bearing: "Fluid dynamic",
          rgb: "3 pin 5V Addressable RGB",
        },
        cpu_block_spec: { plate: "Copper" },
        cpu_block_socket: [
          { socket: "LGA1150" },
          { socket: "LGA1151" },
          { socket: "LGA1155" },
          { socket: "LGA1156" },
          { socket: "LGA1200" },
          { socket: "LGA1700" },
          { socket: "sTR4" },
          { socket: "AM5" },
          { socket: "AM4" },
          { socket: "sTR5" },
        ],
        pump_spec: { width: 87.6, length: 87.6, height: 77.7 },
        radiator_spec: {
          form_factor: "360",
          width: 119,
          length: 394,
          height: 27,
          material: "Alluminium",
        },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("maps a case fan", () => {
    const { parts, issues, unread } = map(Cooler, {
      url: "https://www.gigabyte.com/CPU-Cooler/AORUS-140-ARGB-FAN",
      Model: "AORUS 140 ARGB FAN",
      Fan: "Dimensions : 140 x 25 mm<br>\nSpeed : 800 ~ 1700 RPM +/-10%<br>\nBearing type : Sleeve (Graphene Nano Lubricant)<br>\nAir Flow : 30.3 ~ 60.64 CFM <br>\nPressure : 0.59 ~ 2.18 mmH2O<br>\nNoise Level : 8.9 ~ 35.8 dBA<br>\nMTTF : 73,500 Hours<br>\nConnector : 4-Pin PWM / ARGB header<br>\nVoltage : 12V<br>\nInput Power : 6W<br>\nInput Current : 0.5A",
      Warranty: "3 Years",
    });

    expect(parts).toEqual([
      {
        part: "fan",
        name: "Gigabyte AORUS 140 ARGB FAN",
        code_name: "AORUS 140 ARGB FAN",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/CPU-Cooler/AORUS-140-ARGB-FAN",
        fan_spec: {
          form_factor: "140",
          width: 140,
          length: 140,
          height: 25,
          voltage: 12,
          speed: 1700,
          airflow: 60.64,
          noise: 35.8,
          static_pressure: 2.18,
          bearing: "Sleeve",
          connector: "4 pin",
          rgb: "3 pin 5V Addressable RGB",
        },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("maps an air cooler, and reports the unknown sockets", () => {
    const { parts, issues, unread } = map(Cooler, {
      url: "https://www.gigabyte.com/CPU-Cooler/XTC700",
      Model: "XTC700",
      "Rated Voltage": "Fan :12V DC , LED : 3V",
      "Rated Current": "0.5A",
      "CPU Socket":
        "Intel: 2011 / 1366 / 1156 / 1155 / 1151 / 1150 / 775 / Kaby Lake<br>\r\nAMD: FM2+, FM2, FM1, AM3+, AM3, AM2+, AM2, 939, 754",
      "Fan Speed": "500-1700 RPM±10%",
      "Dimensions (LxWxH)": "139 x 109 x 169 mm",
      "Bearing Type": "2 Ball Bearing",
      "Fan Air Flow": "14-53 CFM ±10%",
      "Fan Air Pressure": "0.2-1.93 mmH2O ±10%",
      "Noise Level": "12 ~ 31 dBA",
      TDP: ">200W",
      "Heat Sink Dimensions (LxWxH)": "133 x  59 x 158 mm",
      "Heat Sink Material": "3 x 10mm Heat Pipes / Aluminum Fins",
      "Heat Sink Weight": "740 g",
      "Heat Pipe Dimensions": "Ø10 mm",
      "Fan Dimensions": "Ø120*25mm*2PCS",
      "Fan Life Expectancy": "70000 Hrs",
      Connector:
        "Fan: 4-Pin<br>\nLED: 9-Pin USB header from motherboard (downloads the software to control)",
      "Fan Weight": "162 g",
    });

    expect(parts).toEqual([
      {
        part: "cooler",
        name: "Gigabyte XTC700",
        code_name: "XTC700",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/CPU-Cooler/XTC700",
        fan_spec: {
          form_factor: "120",
          width: 120,
          length: 120,
          height: 25,
          count: 2,
          voltage: 12,
          speed: 1700,
          airflow: 53,
          noise: 31,
          static_pressure: 1.93,
          bearing: "Ball",
          connector: "4 pin",
        },
        cpu_block_socket: [
          { socket: "LGA2011" },
          { socket: "LGA2011-3" },
          { socket: "LGA1366" },
          { socket: "LGA1156" },
          { socket: "LGA1155" },
          { socket: "LGA1151" },
          { socket: "LGA1150" },
          { socket: "LGA775" },
          { socket: "FM2+" },
          { socket: "FM2" },
          { socket: "FM1" },
          { socket: "AM3+" },
          { socket: "AM3" },
          { socket: "AM2+" },
          { socket: "AM2" },
        ],
        radiator_spec: { width: 109, length: 139, height: 169, material: "Alluminium" },
      },
    ]);
    expect(issues).toEqual([
      { field: "cpu_block_socket", reason: "no matching socket", value: "Kaby Lake" },
      { field: "cpu_block_socket", reason: "no matching socket", value: "939" },
      { field: "cpu_block_socket", reason: "no matching socket", value: "754" },
    ]);
    expect(unread).toEqual([]);
  });
});

describe("Gigabyte memory", () => {
  it("maps a kit", () => {
    const { parts, issues, unread } = map(RAM, {
      url: "https://www.gigabyte.com/Memory/AORUS-RGB-Memory-DDR5-32GB--2x16GB-6000MT-s",
      Model: "AORUS RGB Memory DDR5 32GB (2x16GB) 6000MT/s",
      "Memory Type": "DDR5 UDIMM",
      Capacity: "32GB kit (2x16GB)",
      "Multi-Channel Kit": "Dual Channel Kit",
      "SPD Latency": "40-40-40-77",
      "SPD Speed": "4800MT/s",
      "SPD Voltage": "1.1V",
      "Tested Latency": "40-40-40-76",
      "Tested Speed": "6000MT/s",
      "Tested Voltage": "1.35V",
      "Heatspreader Color": "AORUS Gray",
      "Package Memory Pin": "288",
      "Performance Profile": "XMP 3.0  & EXPO (Rev. 1.1)",
      Warranty: "Limited Lifetime",
    });

    expect(parts).toEqual([
      {
        part: "ram",
        name: "Gigabyte AORUS RGB Memory DDR5 32GB (2x16GB) 6000MT/s",
        code_name: "AORUS RGB Memory DDR5 32GB (2x16GB) 6000MT/s",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Memory/AORUS-RGB-Memory-DDR5-32GB--2x16GB-6000MT-s",
        ram_spec: {
          speed: 6000,
          capacity: 32,
          voltage: 1.35,
          latency: [40, 40, 40, 76],
          kit: 2,
          form_factor: "DIMM",
          interface: "DDR5",
        },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("reports a latency for each platform", () => {
    const { parts, issues, unread } = map(RAM, {
      url: "https://www.gigabyte.com/Memory/AORUS-RGB-Memory-DDR4-16GB--2x8GB-4400MT-s",
      Model: "AORUS RGB Memory DDR4 16GB (2x8GB) 4400MT/s",
      "Memory Type": "DDR4",
      Capacity: "16GB kit (2x8GB)",
      "Multi-Channel Kit": "Dual Channel Kit",
      "SPD Latency": "19-19-19-43 for Intel Platform<br>\n20-19-19-43 for AMD Ryzen",
      "SPD Speed": "2666MT/s",
      "SPD Voltage": "1.2V",
      "Speed Rating": "PC4 35200 (4400MT/s)",
      "Tested Latency":
        "19-26-26-46 for Intel Z490 Platform<br>\n20-26-26-46 for AMD X570 Platform",
      "Tested Speed": "4400MT/s",
      "Tested Voltage": "1.5v",
      "Heatspreader Color": "AORUS Gray",
      "Package Memory Pin": "288",
      "Performance Profile": "XMP 2.0",
      Warranty: "Limited Lifetime",
    });

    expect(parts).toEqual([
      {
        part: "ram",
        name: "Gigabyte AORUS RGB Memory DDR4 16GB (2x8GB) 4400MT/s",
        code_name: "AORUS RGB Memory DDR4 16GB (2x8GB) 4400MT/s",
        series: "AORUS",
        brand: "Gigabyte",
        url: "https://www.gigabyte.com/Memory/AORUS-RGB-Memory-DDR4-16GB--2x8GB-4400MT-s",
        ram_spec: {
          speed: 4400,
          capacity: 16,
          voltage: 1.5,
          kit: 2,
          form_factor: "DIMM",
          interface: "DDR4",
        },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "ram_spec.latency",
        reason: "depends on the platform",
        value: "19-26-26-46 for Intel Z490 Platform\n20-26-26-46 for AMD X570 Platform",
      },
    ]);
    expect(unread).toEqual([]);
  });
});
