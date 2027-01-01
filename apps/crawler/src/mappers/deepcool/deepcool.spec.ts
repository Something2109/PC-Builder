import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";
import PSU from "./psu";

const map = (source: MapperSource, raw: Record<string, unknown>) =>
  mapRecord("Deepcool", source, raw);

const page = (path: string) => `https://www.deepcool.com/products/${path}`;

/** The columns of a fan that do not change between the tests. */
const FAN = {
  "Fan Connector": "4-pin PWM",
  "Fan Rated Voltage": "12 VDC",
  "Fan Rated Current": "0.3 A",
  "Fan Power Consumption": "3.6 W",
};

describe("Deepcool cases", () => {
  const CH260 = {
    url: page(
      "Cases/CH260-High-Airflow-M-ATX-Compact-Case-Supports-Rear-Connector-Motherboards/2025/20030.shtml"
    ),
    img: "https://cdn.deepcool.com/public/ProductFile/CH260/Gallery/800X800/01.jpg?q=90",
    Model: "CH260",
    Tags: "CHSERIES MidTower MicroATX MiniITX TopLiquid360MM",
    "Product Dimensions": "438mm*225mm*312.5mm(L×W×H)",
    "Net Weight": "5.3Kg",
    Materials: "ABS+SPCC+Tempered Glass",
    "Motherboard Support": "Mini-ITX / Micro-ATX<br>Micro-ATX(Rear Connector)",
    "Front I/O Ports": "USB3.0×2、Gen2 Type-C x1、Audio/Mic×1",
    '3.5" Drive Bays': "1",
    '2.5" Drive Bays': "1",
    "Expansion Slots": "4Slots",
    "Pre-Installed Fans": "None",
    "Fan Support": "Front:2×120mm<br>Top:3×120mm/2×140mm<br>Rear: 1×120mm",
    "Radiator Support": "Front: NA<br>Top:120/240/360mm<br>Bottom: NA<br>Rear:120mm",
    "CPU Cooler Height Limit": "174mm",
    "GPU Size Limit": "388/413mm（No Front fans）",
    "Power Supply Type": "ATX PS2（maximum length: 150mm）",
    EAN: "6933412765233",
    "P/N": "R-CH260-BKNGM0-G-1",
  };

  it("maps a case", () => {
    const { parts, issues, unread } = map(Case, CH260);
    expect(unread).toEqual([]);
    expect(issues).toEqual([
      {
        field: "case_spec.max_graphic_card_length",
        reason: "several lengths, the longest is kept",
        value: "388/413mm(No Front fans)",
      },
    ]);
    expect(parts).toEqual([
      {
        part: "case",
        brand: "Deepcool",
        name: "Deepcool CH260 R-CH260-BKNGM0-G-1",
        code_name: "R-CH260-BKNGM0-G-1",
        series: "CH",
        url: CH260.url,
        image_url: CH260.img,
        case_spec: {
          form_factor: "Mid-Tower",
          length: 438,
          width: 225,
          height: 312.5,
          expansion_slot: 4,
          max_cooler_height: 174,
          max_graphic_card_length: 413,
          max_psu_length: 150,
        },
        case_mainboard_support: [{ form_factor: "Mini-ITX" }, { form_factor: "microATX" }],
        case_fan_support: [
          { case_side: "Front", form_factor: "120", count: 2 },
          { case_side: "Top", form_factor: "120", count: 3 },
          { case_side: "Top", form_factor: "140", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ],
        case_radiator_support: [
          { case_side: "Top", form_factor: "120" },
          { case_side: "Top", form_factor: "240" },
          { case_side: "Top", form_factor: "360" },
          { case_side: "Rear", form_factor: "120" },
        ],
        case_hard_drive_support: [
          { place: "Drive Bay", form_factor: "3.5", count: 1 },
          { place: "Drive Bay", form_factor: "2.5", count: 1 },
        ],
        case_psu_support: [{ psu_support: "ATX PS/2" }],
        external_ports: [
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 2 },
          { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
          { type: "Audio", name: "Line-Out/Mic-In HD Audio Port", count: 1 },
        ],
      },
    ]);
  });

  it("reads the places of a small case, some of them on one line", () => {
    const { parts, issues } = map(Case, {
      ...CH260,
      "Front I/O Ports": "USB3.0×2、Audio×1、TypeC×1",
      '3.5" Drive Bays': "1（2.5 SSD / 3.5 HDD / Front 120 FAN :Choose one of the three）",
      '2.5" Drive Bays': "2+1",
      "Fan Support":
        "Front: NA Top: 3×120mm/2x140mm<br>Side: 3×120 / 3×140/ 2×180mm<br>PSU Shrouded: 3×120mm",
      "Radiator Support": "Top: Pre-Installed 360mm<br>Side:120/240mm",
      "GPU Size Limit": "Length: SFX/SFX-L: 305mm / ATX: 230mm<br>Height: 138mm<br>Width: 65mm",
      "Power Supply Type": "ATX PS2（maximum length: 140mm)/SFX/SFX-L",
    });
    expect(parts[0]).toMatchObject({
      case_spec: { max_graphic_card_length: 305, max_psu_length: 140 },
      case_fan_support: [
        { case_side: "Top", form_factor: "120", count: 3 },
        { case_side: "Top", form_factor: "140", count: 2 },
        { case_side: "Side", form_factor: "120", count: 3 },
        { case_side: "Side", form_factor: "140", count: 3 },
        { case_side: "Side", form_factor: "180", count: 2 },
      ],
      case_radiator_support: [
        { case_side: "Side", form_factor: "120" },
        { case_side: "Side", form_factor: "240" },
      ],
      case_hard_drive_support: [{ count: 1 }, { count: 3 }],
      case_psu_support: [
        { psu_support: "ATX PS/2" },
        { psu_support: "SFX" },
        { psu_support: "SFX-L" },
      ],
      external_ports: [{ name: "USB 3.0 Type-A" }],
    });
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["case_spec.max_graphic_card_length", "SFX/SFX-L: 305mm / ATX: 230mm"],
      ["case_fan_support", "PSU Shrouded: 3×120mm"],
      ["case_radiator_support", "Top: Pre-Installed 360mm"],
      ["external_ports", "Audio×1"],
      ["external_ports", "TypeC×1"],
    ]);
  });

  it("maps the older pages", () => {
    const macube = map(Case, {
      Model: "MACUBE 110 WH",
      "Product Dimensions": "400mm×225mm×431mm(L×W×H)",
      "3.5' Drive Bays": "2",
      "2.5' Drive Bays": "2",
      "External 3.5'' Drive Bays": "0",
      "5.25' Drive Bays": "0",
      "Power Supply Type": "ATX PS2 （maximum length: 160mm）",
      "I/O Ports": "USB3.0×2、Audio×1",
      "Cooling Fans Compatibility":
        "Pre-installed: Rear: 1×120mm DC fan; Optional: Front: 120mm×3/140mm×2， Top: 120mm×2/140mm×2",
      "Liquid Cooler Compatibility": "Front: 120/140/240/280; TOP: 120/140/240/280 Rear: 120；",
      "VGA Length Limit": "378mm (320mm with a front-mounted radiator)",
      "PN Code": "R-MACUBE110-WHNGM1N-G-1",
    });
    expect(macube.unread).toEqual([]);
    expect(macube.parts[0]).toMatchObject({
      code_name: "R-MACUBE110-WHNGM1N-G-1",
      case_spec: { length: 400, width: 225, height: 431, max_graphic_card_length: 378 },
      case_fan_support: [
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 2 },
        { case_side: "Top", form_factor: "120", count: 2 },
        { case_side: "Top", form_factor: "140", count: 2 },
      ],
      case_hard_drive_support: [
        { form_factor: "3.5", count: 2 },
        { form_factor: "2.5", count: 2 },
      ],
    });
    expect(macube.parts[0].case_radiator_support).toHaveLength(9);

    const smarter = map(Case, {
      Model: "SMARTER",
      Motherboards: "MICRO ATX/MINI-ITX",
      "Dimension (L×W×H)": "420*201*365mm",
      '3.5" Drive Bays': "3 (1 external, 2 internal )",
      '2.5" Drive Bays': "1 (internal)",
      "I/O Panel": "1×USB3.0/1×USB2.0/Audio×1/Mic×1",
      "Cooling Fans": "Optional: Rear: 1×120/80mm; Front: 1×120/90/80mm; side: 1×120mm.",
      "Power Supply Type": "ATX PS2",
      "CPU Cooler Compatibility": "166mm height /Liquid Cooler: 120mm at front/rear",
      "VGA Compatibility": "320mm",
    });
    expect(smarter.unread).toEqual([]);
    expect(smarter.parts[0]).toMatchObject({
      name: "Deepcool SMARTER",
      code_name: "SMARTER",
      case_spec: {
        length: 420,
        width: 201,
        height: 365,
        max_cooler_height: 166,
        max_graphic_card_length: 320,
      },
      case_fan_support: [
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Rear", form_factor: "80", count: 1 },
        { case_side: "Front", form_factor: "120", count: 1 },
        { case_side: "Front", form_factor: "80", count: 1 },
        { case_side: "Side", form_factor: "120", count: 1 },
      ],
      case_hard_drive_support: [
        { form_factor: "3.5", count: 2 },
        { form_factor: "2.5", count: 1 },
      ],
      external_ports: [
        { name: "USB 3.0 Type-A" },
        { name: "USB 2.0 Type-A" },
        { name: "Line-Out HD Audio Port" },
        { name: "Mic-In HD Audio Port" },
      ],
    });
  });

  it("maps the pages with the letters of the sides in the key", () => {
    const { parts, issues, unread } = map(Case, {
      Model: "MATREXX 70",
      Motherboards: "E-ATX/ATX/Micro ATX/Mini-ITX",
      "Case Type": "Middle Tower",
      "Product Dimensions (L×W×H)": "483×228×492(L×W×H)",
      "Carton Dimension (LxWxH)": "537×285×539mm",
      "I/O Ports": "2×USB3.0/1×USB2.0/1xAudio(HD)/1xMic",
      "Expansion Slots": "7 +2",
      "Cooling Fans Support":
        "<div> Rear: 1 X 120mm LED fan. Optional: Front: 3×120/140mm; Top: 2 X 120mm</div>",
      "Liquid Cooler Support": "Front: 120/140mm radiator; Rear: 120mm radiator",
      "Power Supply Type": "ATX PS2 (maximum length: 200mm)",
      "Graphics-card Length Limit": "250mm",
    });
    expect(unread).toEqual([]);
    expect(issues).toEqual([]);
    expect(parts[0]).toMatchObject({
      case_spec: {
        form_factor: "Mid-Tower",
        length: 483,
        width: 228,
        height: 492,
        expansion_slot: 7,
        max_graphic_card_length: 250,
      },
      case_fan_support: [
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Front", form_factor: "120", count: 3 },
        { case_side: "Front", form_factor: "140", count: 3 },
        { case_side: "Top", form_factor: "120", count: 2 },
      ],
      case_radiator_support: [
        { case_side: "Front", form_factor: "120" },
        { case_side: "Front", form_factor: "140" },
        { case_side: "Rear", form_factor: "120" },
      ],
      external_ports: [
        { name: "USB 3.0 Type-A", count: 2 },
        { name: "USB 2.0 Type-A", count: 1 },
        { name: "Line-Out HD Audio Port" },
        { name: "Mic-In HD Audio Port" },
      ],
    });
  });

  it("does not guess the sides of a case without their letters", () => {
    const { parts, issues } = map(Case, {
      Model: "CL500",
      "Product Dimensions": "500X450X220mm",
      "Power Supply Type": "ATX PS2",
    });
    expect(parts[0].case_spec).toBeUndefined();
    expect(issues).toMatchObject([{ field: "case_spec", value: "500X450X220mm" }]);
  });

  it("leaves the panels out", () => {
    const { skipped, unread } = map(Case, {
      Model: "VIEW PANEL 100",
      "Overall Dimension": "328.1x206.1x13.5mm(L×W×H)",
      "P/N": "R-VIEW-PANEL-BK-G",
    });
    expect(skipped).toBe(true);
    expect(unread).toEqual([]);
  });
});

describe("Deepcool power supplies", () => {
  it("maps a page with one part number for each country", () => {
    const { parts, issues, unread } = map(PSU, {
      Model: "PK750D",
      Tags: "PKSERIES Wattage700 Bronze ModularityNone FormFactorATX",
      Type: "ATX12V V2.4",
      "Product Dimensions": "150×140×86mm (W x L x H)",
      "80PLUS Certifications": "Bronze",
      "Fan Bearing": "Hypro Bearing",
      Efficiency: "≥85% Under Typical Load(50% Loading)",
      "Hold Up Time": "≥16ms(80% Load)",
      "EAN P/N": "6933412715351 R-PK750D-FA0B-CN<br>6933412715368 R-PK750D-FA0B-AU<br>",
      Cables:
        "Main Power Connector 24 (20+4)Pin x1 | X1<br>EPS 12V Connector 8 (4+4)Pin x2 | X1<br>" +
        "PCI-E (6+2)Pin x2 | X2<br>SATA x4 | X2<br>4Pin Peripheral x4 | X1",
    });
    expect(unread).toEqual([]);
    expect(issues).toEqual([]);
    expect(parts).toEqual([
      {
        part: "psu",
        brand: "Deepcool",
        name: "Deepcool PK750D",
        code_name: "PK750D",
        series: "PK",
        psu_spec: {
          wattage: 750,
          efficiency: "80 PLUS Bronze",
          form_factor: "ATX PS/2",
          width: 150,
          length: 140,
          height: 86,
          modular: "Non-Modular",
        },
        psu_connector: [
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
          { type: "PCIe 6 + 2 pin", count: 4 },
          { type: "SATA", count: 8 },
          { type: "Molex 4 pin", count: 4 },
        ],
      },
    ]);
  });

  it("reads the cables with several connectors", () => {
    const { parts, issues } = map(PSU, {
      Model: "DQ1000M-V3L",
      Tags: "DQSERIES Wattage100 Gold ModularityFull FormFactorATX",
      Type: "ATX12V V3.1",
      "Efficiency certification": "80Plus Gold/Cybenetics Silver/PPLP Silver",
      Cables:
        "CPU8Pin x 1 | X1<br>CPU8(4+4)Pin x 1 | X1<br>12V-2x6(16Pin) x 1 | X1<br>" +
        "SATA×3+4pin Peripheral×1 | X2<br>PCI-E8Pin x 2 to 12VHPWR(16Pin) x 1 | X1",
    });
    expect(parts[0]).toMatchObject({
      psu_spec: { wattage: 1000, efficiency: "80 PLUS Gold", modular: "Full-Modular" },
      psu_connector: [
        { type: "ATX 12V 4 + 4 pin", count: 2 },
        { type: "12VHPWR", count: 1 },
        { type: "SATA", count: 6 },
        { type: "Molex 4 pin", count: 2 },
      ],
    });
    expect(issues).toEqual([
      {
        field: "psu_connector",
        reason: "no matching connector",
        value: "PCI-E8Pin x 2 to 12VHPWR(16Pin) x 1",
      },
    ]);
  });

  it("believes the page more than the name for the power", () => {
    const { parts } = map(PSU, {
      Model: "DE600",
      Tags: "Wattage499 None ModularityNone FormFactorATX",
      Type: "ATX 12V V2.4",
      Dimension: "150×140×86mm (W x L x H)",
      "Output Capacity": "450W",
      "P/N": "DP-DE600US-PH<br>",
    });
    expect(parts[0]).toMatchObject({
      code_name: "DP-DE600US-PH",
      psu_spec: { wattage: 450, length: 140 },
    });
    expect(parts[0].psu_spec?.efficiency).toBeUndefined();
  });

  it("does not take a power that the list denies, nor a cable", () => {
    const { parts, issues } = map(PSU, {
      Model: "PF750",
      Tags: "Wattage499",
      Type: "ATX12V V2.4",
      "80PLUS Certifications": "230V EU White",
    });
    expect(parts[0].psu_spec).toEqual({ efficiency: "80 Plus", form_factor: "ATX PS/2" });
    expect(issues).toMatchObject([{ field: "psu_spec.wattage" }]);
    expect(map(PSU, { Model: "12VHPWR cable", "Cable Length": "650mm" }).skipped).toBe(true);
  });
});

describe("Deepcool air coolers", () => {
  it("maps a cooler", () => {
    const { parts, issues, unread } = map(Cooler, {
      ...FAN,
      Model: "AK620",
      Tags: "AKSERIES FanSize120MM Heatpipes6 INTEL20662011V32011 INTEL1851 INTEL1700 INTEL1200115111501155 AMDAM5 AMDAM4 NonLED",
      "Product Dimensions": "129×138×160 mm(L×W×H)",
      "Heatsink Dimensions": "127×110×157 mm(L×W×H)",
      Heatpipe: "Ø6 mm×6 pcs",
      "Fan Dimensions": "120×120×25 mm(L×W×H)",
      "Fan Speed": "500~1850 RPM±10%",
      "Fan Airflow": "68.99 CFM",
      "Fan Air Pressure": "2.19 mmAq",
      "Fan Noise": "≤28 dB(A)",
      "Bearing Type": "Fluid Dynamic Bearing",
      "P/N": "R-AK620-BKNNMT-G",
    });
    expect(unread).toEqual([]);
    expect(issues).toEqual([]);
    expect(parts).toEqual([
      {
        part: "cooler",
        brand: "Deepcool",
        name: "Deepcool AK620 R-AK620-BKNNMT-G",
        code_name: "R-AK620-BKNNMT-G",
        series: "AK",
        radiator_spec: { length: 129, width: 138, height: 160 },
        fan_spec: {
          form_factor: "120",
          length: 120,
          width: 120,
          height: 25,
          voltage: 12,
          speed: 1850,
          airflow: 68.99,
          static_pressure: 2.19,
          noise: 28,
          bearing: "Fluid dynamic",
          connector: "4 pin",
        },
        cpu_block_socket: [
          "LGA2066",
          "LGA2011-3",
          "LGA2011",
          "LGA1851",
          "LGA1700",
          "LGA1200",
          "LGA1151",
          "LGA1150",
          "LGA1155",
          "AM5",
          "AM4",
        ].map((socket) => ({ socket })),
      },
    ]);
  });

  it("only has the first of two different fans", () => {
    const { parts, issues, unread } = map(Cooler, {
      Model: "ASSASSIN IV",
      "Product Dimensions": "144×147×164 mm(L×W×H)",
      "Fan Dimensions": "140×140×25 mm(L×W×H) / 120×120×25 mm(L×W×H)",
      "Fan Speed (Performance Mode)": "500~1800 RPM±10% / 500~1700 RPM±10%",
      "Fan Airflow (Performance Mode)": "61.25 CFM / 58.06 CFM",
      "Fan Air Pressure (Performance Mode)": "3.76 mmAq / 2.1 mmAq",
      "Overall Noise (Performance Mode)": "≤29.3 dB(A)",
      "Fan Speed (Quiet Mode)": "500~1450 RPM±10% / 500~1350 RPM±10%",
      "Fan Rated Voltage": "12 VDC",
      "Rated Voltage": "12 VDC",
    });
    expect(unread).toEqual([]);
    expect(issues).toMatchObject([
      { field: "fan_spec", reason: "two fans, the first one is kept" },
    ]);
    expect(parts[0].fan_spec).toEqual({
      form_factor: "140",
      length: 140,
      width: 140,
      height: 25,
      voltage: 12,
      speed: 1800,
      airflow: 61.25,
      static_pressure: 3.76,
    });
  });

  it.each([
    ["500~1850 RPM±10%<br>0 RPM&lt;5 % PWM", 1850],
    ["900~1500 RPM±10% | 1300 PWM±10%", 1500],
    ["2700±10% RPM(max)", 2700],
    ["500±200 RPM-2950 RPM±10%（MAX）", 2950],
    ["1300 RPM+10%", 1300],
    ["900±150-1800±10%RPM", 1800],
    ["700±200~1200±10%RPM", 1200],
  ])("reads the fan speed %s", (text, speed) => {
    const { parts } = map(Cooler, {
      Model: "X",
      "Product Dimensions": "1×1×1 mm(L×W×H)",
      "Fan Speed": text,
    });
    expect(parts[0].fan_spec?.speed).toBe(speed);
  });

  it("maps the older pages, with a round fan", () => {
    const { parts, issues, unread } = map(Cooler, {
      Model: "THETA 9",
      Tags: "HeatpipesNone INTEL1200115111501155 INTEL9999 NonLED discontinued",
      "Overall Dimension": "100X100X46.5 mm(L×W×H)",
      "Fan Dimension": "Φ92×25 mm(L×W×H)",
      "Bearing Type": "Hydro Bearing",
      "Rated Voltage": "12VDC",
      "Operating Voltage": "10.8～13.2VDC",
      "Started Voltage": "7VDC",
      "Rated Current": "0.20±10%A",
      "Power Input": "2.4W",
      "Max. Air Flow": "42.95CFM",
      Noise: "31.6dB(A)",
    });
    expect(unread).toEqual([]);
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["cpu_block_socket", "INTEL9999"],
    ]);
    expect(parts[0]).toMatchObject({ fan_spec: { bearing: "Hydraulic" } });
    expect(parts[0]).toMatchObject({
      radiator_spec: { length: 100, width: 100, height: 46.5 },
      fan_spec: {
        form_factor: "92",
        length: 92,
        width: 92,
        height: 25,
        voltage: 12,
        airflow: 42.95,
        noise: 31.6,
      },
    });
  });
});

describe("Deepcool liquid coolers", () => {
  const LE240 = {
    ...FAN,
    Model: "LE240 LITE",
    Tags: "LESERIES RadiatorSize240MM FanSize120MM INTEL1700 AMDTRX4TR4 AMDAM5 ARGB",
    "Radiator Dimensions": "282×120×27 mm(L×W×H)",
    "Radiator Material": "Aluminum",
    "Tube length": "410 mm",
    "Pump Dimensions": "93×80×52 mm(L×W×H)",
    "Pump Speed": "2550 RPM±10%",
    "Pump Connector": "3-pin",
    "Pump Rated Voltage": "12 VDC",
    "Pump Power Consumption": "1.92 W",
    "Fan Dimensions": "120×120×25 mm(L×W×H)",
    "Bearing Type": "Fluid Dynamic Bearing",
    "LED Type": "Addressable RGB LED",
    "LED Connector": "3-pin(+5V-D-G)",
    "LED Power Consumption": "2.4 W（PUMP）/ 2.1 W（FAN×2）",
    "P/N": "R-LE240-LITE-BKAP-G",
  };

  it("maps a cooler", () => {
    const { parts, issues, unread } = map(AIO, LE240);
    expect(unread).toEqual([]);
    expect(issues).toEqual([]);
    expect(parts).toEqual([
      {
        part: "aio",
        brand: "Deepcool",
        name: "Deepcool LE240 LITE R-LE240-LITE-BKAP-G",
        code_name: "R-LE240-LITE-BKAP-G",
        series: "LE",
        radiator_spec: {
          form_factor: "240",
          length: 282,
          width: 120,
          height: 27,
          material: "Alluminium",
        },
        fan_spec: {
          form_factor: "120",
          length: 120,
          width: 120,
          height: 25,
          count: 2,
          voltage: 12,
          bearing: "Fluid dynamic",
          connector: "4 pin",
          rgb: "3 pin 5V Addressable RGB",
        },
        pump_spec: {
          length: 93,
          width: 80,
          height: 52,
          voltage: 12,
          wattage: 1.92,
          control_connector: "3 pin",
        },
        cpu_block_spec: { rgb: "3 pin 5V Addressable RGB" },
        cpu_block_socket: ["LGA1700", "sTRX4", "sTR4", "AM5"].map((socket) => ({ socket })),
      },
    ]);
  });

  it("only gives the light to the part that has it", () => {
    const { parts } = map(AIO, { ...LE240, "LED Power Consumption": "2.0 W（PUMP）" });
    expect(parts[0].cpu_block_spec?.rgb).toBe("3 pin 5V Addressable RGB");
    expect(parts[0].fan_spec?.rgb).toBeUndefined();
  });

  it("reports a radiator that has not the size of the list", () => {
    const { parts, issues } = map(AIO, { ...LE240, Tags: "RadiatorSize360MM" });
    expect(parts[0].radiator_spec?.form_factor).toBeUndefined();
    expect(parts[0].fan_spec?.count).toBeUndefined();
    expect(issues).toMatchObject([{ field: "radiator_spec.form_factor" }]);
  });
});

describe("Deepcool fans", () => {
  it("maps a pack of fans", () => {
    const { parts, unread } = map(Fan, {
      Model: "RF120M 5 IN 1",
      Tags: "RFSERIES RadiatorSize FanSize120MM PWMYes RGB",
      "Fan Dimension": "120×120×25 mm(L×W×H)",
      "FAN Speed": "500~1500 RPM±10%",
      "Fan Air Flow": "56.5 CFM",
      "Fan Air Pressure": "1.09mmH2O",
      "Fan Noise Level": "19.8~24dB(A)",
      "FAN Operating Voltage": "10.8～13.2VDC",
      "FAN Starting Voltage": "7VDC",
      "LED Control": "M/B with 5V ADD-RGB Header",
      "LED Type": "RGB LED",
      "LED Connector": "4-pin(+12V-G-R-B)",
      "LED Rated Voltage": "12VDC",
      "P/N": "DP-FRGB-RF120-5C-M",
    });
    expect(unread).toEqual([]);
    expect(parts).toEqual([
      {
        part: "fan",
        brand: "Deepcool",
        name: "Deepcool RF120M 5 IN 1 DP-FRGB-RF120-5C-M",
        code_name: "DP-FRGB-RF120-5C-M",
        series: "RF",
        fan_spec: {
          form_factor: "120",
          length: 120,
          width: 120,
          height: 25,
          count: 5,
          speed: 1500,
          airflow: 56.5,
          static_pressure: 1.09,
          noise: 24,
          rgb: "4 pin 12V RGB",
        },
      },
    ]);
  });

  it("maps the fans sharing a frame, with the highest of two speeds", () => {
    const { parts, issues } = map(Fan, {
      Model: "FD36R ARGB",
      "Fan Dimensions": "360×120×25 mm(L×W×H)",
      "Fan Speed": "500~1700 RPM±10% / 500~2150 RPM±10%",
      "Fan Airflow": "50.98 CFM / 60.12 CFM",
      "Noise level in front": "≤26.45 dB(A) / ≤30.36 dB(A)",
      "Noise level on the side": "≤23.07 dB(A) / ≤26.40 dB(A)",
      "LED Type": "Addressable RGB LED",
      "LED Connector": "3-pin（+5V-D-G）",
    });
    expect(parts[0].fan_spec).toEqual({
      form_factor: "120",
      height: 25,
      count: 3,
      speed: 2150,
      airflow: 60.12,
      noise: 30.36,
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(issues).toMatchObject([{ field: "fan_spec", reason: "size of the joined fans" }]);
  });
});

it("reads the noise of a cooler told for several speeds", () => {
  const { parts, unread } = map(Cooler, {
    url: page("Cooling/cpuaircoolers/StationX-622/2026/1.shtml"),
    Model: "StationX 622",
    "Fan Noise(50%/75%/100%RPM)": "≤37.33 dB(A)",
  });
  expect(parts[0].fan_spec).toMatchObject({ noise: 37.33 });
  expect(unread).toEqual([]);
});
