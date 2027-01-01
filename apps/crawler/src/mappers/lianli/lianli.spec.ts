import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Fan from "./fan";
import PSU from "./psu";

const map = (source: MapperSource, raw: Record<string, string>) => {
  const result = mapRecord("Lian Li", source, {
    url: "https://lian-li.com/product/x/",
    img: "https://lian-li.com/1.png",
    ...raw,
  });
  return { ...result, part: result.parts[0], fields: result.issues.map(({ field }) => field) };
};
const names = ({ parts }: ReturnType<typeof map>) =>
  parts.map(({ name, code_name }) => [name, code_name]);

const FAN = {
  Product: "UNI FAN CL WIRELESS",
  "PRODUCT NAME": "UNI FAN CL Wireless",
  MODEL: "12CL1W3W WHITE",
  COLOR: "WHITE",
  "NUMBER OF FANS": "3",
  CONTROLLER: "No",
  "FAN DIMENSION": "124x120x28mm",
  "RATED VOLTAGE": "DC 12V (FAN) & 5V (LED)",
  "FAN SPEED": "0,250~2150 RPM",
  "MAX. AIR PRESSURE": "2.52 mmH2O (Maximum)",
  "MAX. AIRFLOW": "77.34 CFM (Maximum)",
  "ACOUSTIC NOISE": "29.8 dBA (Maximum)",
  "BEARING TYPE": "FDB",
  "CONNECTOR TYPE": "4-PIN PWM + 9-PIN USB x1",
};

describe("the names of Lian Li", () => {
  const color = (raw: Record<string, string>) => names(map(Fan, { ...FAN, ...raw }));

  it("has the color and the count of the box", () => {
    expect(color({})).toEqual([
      ["Lian Li UNI FAN CL Wireless White (3 Pack) 12CL1W3W", "12CL1W3W"],
    ]);
    expect(color({ "PRODUCT NAME": "UNI FAN TL FLEX 3 PACK" })).toEqual([
      ["Lian Li UNI FAN TL FLEX 3 PACK White 12CL1W3W", "12CL1W3W"],
    ]);
  });

  it("finds the color of the model among those of the row", () => {
    expect(color({ MODEL: "12TL1F1B", COLOR: "Black / White", "NUMBER OF FANS": "1" })).toEqual([
      ["Lian Li UNI FAN CL Wireless Black 12TL1F1B", "12TL1F1B"],
    ]);
  });

  it("believes the model over the size of a wrong column", () => {
    const fan = {
      ...FAN,
      "PRODUCT NAME": "UNI FAN TL 140",
      MODEL: "12TL1W",
      "NUMBER OF FANS": "1",
    };
    const result = map(Fan, fan);
    expect(names(result)).toEqual([["Lian Li UNI FAN TL 120 White 12TL1W", "12TL1W"]]);
    expect(result.fields).toEqual(["name"]);
  });

  it("has the size of a liquid cooler", () => {
    const raw = { ...AIO_RAW, "MODEL NAME": "GA II Lite", "MODEL NO.": "GA2L24RB BLACK" };
    expect(names(map(AIO, raw))).toEqual([["Lian Li GA II Lite 240 Black GA2L24RB", "GA2L24RB"]]);
  });

  it("splits the models of one column", () => {
    const parts = map(Case, {
      "PRODUCT NAME": "B4-mATX Mesh",
      "MODEL NO.": "B4X/B4W",
      COLOR: "Black/ White",
      "MOTHERBOARD SUPPORT": "M-ATX",
    });
    expect(names(parts)).toEqual([
      ["Lian Li B4-mATX Mesh Black B4X", "B4X"],
      ["Lian Li B4-mATX Mesh White B4W", "B4W"],
    ]);
  });

  it("tells the generation of the cable, as the same case is sold with several", () => {
    const parts = map(Case, {
      "MODEL NAME": "Q58",
      "MODEL NO.": "Q58X4 BLACK",
      "RISER CABLE GENERATION": "PCIe4.0",
      "MOTHERBOARD SUPPORT": "Mini-ITX",
    });
    expect(names(parts)).toEqual([["Lian Li Q58 Black PCIe 4.0", "Q58X4 Black"]]);
  });

  it("uses the name of the page when the table only has models", () => {
    const parts = map(Case, {
      Product: "LANCOOL 217",
      "MODEL NAME": "LAN217X BLACK",
      "MOTHERBOARD SUPPORT": "ATX",
    });
    expect(names(parts)).toEqual([["Lian Li LANCOOL 217 Black LAN217X", "LAN217X"]]);
  });
});

it("maps a fan", () => {
  const { part, issues, unread } = map(Fan, FAN);
  expect(part.fan_spec).toEqual({
    form_factor: "120",
    length: 124,
    width: 120,
    height: 28,
    count: 3,
    voltage: 12,
    speed: 2150,
    static_pressure: 2.52,
    airflow: 77.34,
    noise: 29.8,
    bearing: "Fluid dynamic",
    connector: "4 pin",
  });
  expect([issues, unread]).toEqual([[], []]);
  // The table comparing the modes of the fans
  expect(map(Fan, { MODEL: "Speed", "120 TL": "0, 200-2600 RPM" }).parts).toEqual([]);
});

const AIO_RAW = {
  "MODEL NAME": "GA II Trinity SL-INF 240",
  "MODEL NO.": "GA2T24INW WHITE",
  COLOR: "White",
  TYPE: "240mm",
  "RADIATOR SIZE": "277.5mm x 119.2mm x 27mm",
  "PUMP SIZE": "74mm x 74mm x 69mm",
  "RADIATOR MATERIAL": "Aluminum",
  "COMPATIBLE CPU SOCKETS": "Intel: LGA 1851 / 1700 / 1200 / 115x\nAMD: AM5 / AM4",
};

it("maps a liquid cooler, with or without fans", () => {
  const { part, unread } = map(AIO, {
    ...AIO_RAW,
    "FAN SIZE": "120mm x 120mm x 25mm",
    "FAN SPEED": "2100 RPM (Max.)",
    "STATIC PRESSURE": "2.66mmH2O (Max.)",
  });
  expect(part).toMatchObject({
    name: "Lian Li GA II Trinity SL-INF 240 White GA2T24INW",
    code_name: "GA2T24INW",
    radiator_spec: {
      form_factor: "240",
      length: 277.5,
      width: 119.2,
      height: 27,
      material: "Alluminium",
    },
    pump_spec: { length: 74, width: 74, height: 69 },
    fan_spec: { form_factor: "120", count: 2, speed: 2100, static_pressure: 2.66 },
  });
  expect(part.cpu_block_socket).toHaveLength(9);
  expect(unread).toEqual([]);
  expect(map(AIO, { ...AIO_RAW, "FAN SPEED": "–" }).part).not.toHaveProperty("fan_spec");
});

it("maps a power supply, whatever the names of its sides", () => {
  const { part, unread } = map(PSU, {
    "PRODUCT NAME": "Edge Platinum V2 1000W",
    MODEL: "EG1000P",
    COLOR: "Black/ White",
    DIMENSIONS: "(D)182 mm X (W)86 mm X (H)150 mm",
    "POWER SUPPLY DESIGN": "Fully Modular",
    "FORM FACTOR": "ATX 3.1",
    CERTIFICATION: "80 PLUS PLATINUM / Cybenetics PLATINUM",
    "MAX. DC OUTPUT": "1000W",
  });
  expect(part.psu_spec).toEqual({
    wattage: 1000,
    efficiency: "80 PLUS Platinum",
    form_factor: "ATX PS/2",
    width: 150,
    length: 182,
    height: 86,
    modular: "Full-Modular",
  });
  expect([part.name, part.code_name]).toEqual([
    "Lian Li Edge Platinum V2 1000W Black",
    "EG1000P Black",
  ]);
  expect(unread).toEqual([]);
  // The hub is on the same page
  expect(map(PSU, { "PRODUCT NAME": "Edge Hub V2", MODEL: "EG-HUB04W" }).parts).toEqual([]);

  const small = map(PSU, {
    "PRODUCT NAME": "SP1000P",
    DIMENSIONS: "(W)125 mm X (H)63.5 mm X (D)100 mm",
    "MAX. DC OUTPUT": "1000W",
  });
  expect(small.part.psu_spec).toMatchObject({
    form_factor: "SFX",
    width: 125,
    height: 63.5,
    length: 100,
  });
});

describe("the cables of Lian Li", () => {
  const RAW = {
    "MODEL NAME": "EDGE1000",
    "MODEL NO.": "EG1000",
    COLOR: "Black",
    DIMENSIONS: "(D)182 mm X (W)86 mm X (H)150 mm",
    EFFICIENCY: "80 PLUS Platinum",
    "MAX. DC OUTPUT": "1000W",
  };
  const connectors = (CONNECTORS: string) => {
    const { part, fields } = map(PSU, { ...RAW, CONNECTORS });
    const list = (part.psu_connector ?? []).map(({ type, count }) => [type, count]);
    return { list, issues: fields.length };
  };

  it("counts the connectors of the cables", () => {
    const { list, issues } = connectors(`1 x 24/20-Pin motherboard connector (500mm) x1pcs
1 x 8/4+4 Pin CPU/ATX 12V connector (550mm) x2pcs
1 x 8/6+2 Pin PCle connector (550m m) x4pcs
1 x 12V-2×6 connector (550mm) × 1pcs
4 x 4-Pin Peripheral connector (500mm-150mm-150mm- 150mm) x1pcs
4 x SATA connector (400mm-150mm-150mm-150mm) x1pcs
4 x Y Type SATA connector (400mm-125mm*2) x1pcs
USB*9pin -Type A connector (550mm) × 1pcs`);
    expect(list).toEqual([
      ["ATX Main 20 + 4 pin", 1],
      ["ATX 12V 4 + 4 pin", 2],
      ["PCIe 6 + 2 pin", 4],
      ["12VHPWR", 1],
      ["Molex 4 pin", 4],
      ["SATA", 8],
    ]);
    expect(issues).toBe(0);
  });

  it("reads the spaces and the older names", () => {
    const { list } = connectors(`1 x 24 / 20-Pin motherboard connector (300mm) x 1pcs
2 x 8 / 4-Pin CPU / ATX 12V connector (450mm-70mm) x 1 pcs
1 x 12V – 2X6 600W connector (650mm) x1pcs
4 x SATA connector (120mm120mm-120mm-120mm) x2pcs`);
    expect(list).toEqual([
      ["ATX Main 20 + 4 pin", 1],
      ["ATX 12V 4 + 4 pin", 2],
      ["12VHPWR", 1],
      ["SATA", 8],
    ]);
  });

  it("believes the lengths over a count of one, and leaves out what is unclear", () => {
    const { list, issues } = connectors(`1 x SATA connector (300mm-15mm-15mm-15mm) x1pcs
1 x 6+2 Pin GPU connector (650mm+100mm) x1pcs
2 x 6+2 Pin GPU connector (650mm) x2pcs`);
    expect(list).toEqual([["SATA", 4]]);
    expect(issues).toBe(1);
  });

  it("has the grade and the small size in the name", () => {
    expect(names(map(PSU, RAW))).toEqual([["Lian Li EDGE1000 Platinum Black", "EG1000 Black"]]);
    const small = {
      ...RAW,
      "MODEL NAME": "SP850",
      "MODEL NO.": "SP850",
      DIMENSIONS: "(W)125 mm X (H)63.5 mm X (D)100 mm",
      EFFICIENCY: "80 PLUS Gold",
    };
    expect(names(map(PSU, small))).toEqual([["Lian Li SP850 SFX Gold Black", "SP850 Black"]]);
  });
});

describe("the cases of Lian Li", () => {
  const RAW = {
    "PRODUCT NAME": "VECTOR U100R",
    "MODEL NUMBER": "U100RX",
    COLOR: "Black / White",
    "DIMENSIONS (DxWxH)": "446 x 239mm x 512.1mm",
    "Motherboard Support": "Back-Connect: ATX, Micro-ATX\nStandard: ATX, Micro-ATX, Mini-ITX",
    "EXPANSION SLOT": "7",
    "GPU LENGTH CLEARANCE": "410mm",
    "CPU COOLER HEIGTH CLEARANCE": "180mm",
    "PSU SUPPORT": "ATX ( Under 170mm )",
    "RADIATOR SUPPORT": "Top: 360mm / 280mm",
    "FAN SUPPORT":
      "Up: 3 x 120mm or 2 x 140mm\nBottom: 3 x 120mm ( Requires fan shroud to be removed )\nRear: 1 x 120mm",
    "I/O PORTS": "Power Button x 1\nUSB 3.0 Type A x 2\nUSB 3.1 Type C x 1",
  };

  it("maps a case", () => {
    const { part, unread } = map(Case, RAW);
    expect(part).toMatchObject({
      name: "Lian Li VECTOR U100R Black U100RX",
      case_spec: {
        length: 446,
        width: 239,
        height: 512.1,
        expansion_slot: 7,
        max_graphic_card_length: 410,
        max_cooler_height: 180,
        max_psu_length: 170,
      },
      case_radiator_support: [
        { case_side: "Top", form_factor: "360" },
        { case_side: "Top", form_factor: "280" },
      ],
      case_fan_support: [
        { case_side: "Top", form_factor: "120", count: 3 },
        { case_side: "Top", form_factor: "140", count: 2 },
        { case_side: "Bottom", form_factor: "120", count: 3 },
        { case_side: "Rear", form_factor: "120", count: 1 },
      ],
      case_psu_support: [{ psu_support: "ATX PS/2" }],
    });
    expect(part.case_mainboard_support).toHaveLength(3);
    expect(part.external_ports).toContainEqual({
      type: "Peripheral",
      name: "USB 3.0 Type-A",
      count: 2,
    });
    expect(unread).toEqual([]);
  });

  it.each([
    ["(D) 403.45mm x (W) 212mm x (H) 534mm\n(D) 403.45mm x (W) 212mm x (H) 524mm (w/o feet)"],
    ["534mm (H) x 212mm (W) x 403.45mm (D)"],
    ["403.45 x 212 x 534mm(DxWxH)"],
  ])("reads the sides of %s", (DIMENSIONS) => {
    const { "DIMENSIONS (DxWxH)": _, ...raw } = RAW;
    expect(map(Case, { ...raw, DIMENSIONS }).part.case_spec).toMatchObject({
      length: 403.45,
      width: 212,
      height: 534,
    });
  });

  it("keeps the most fans when they depend on the power supply", () => {
    const { part } = map(Case, {
      ...RAW,
      "FAN SUPPORT":
        "Top: 120mm x 2 (Pre-installed)\nSide (With SFX PSU) 120mm x 3 / 140mm x 2\nSide (With ATX PSU): 120mm x 2",
      "RADIATOR SUPPORT": "Side (With SFX PSU) 360mm / 280mm\nSide (With ATX PSU): 240mm",
    });
    expect(part.case_fan_support).toEqual([
      { case_side: "Top", form_factor: "120", count: 2 },
      { case_side: "Side", form_factor: "120", count: 3 },
      { case_side: "Side", form_factor: "140", count: 2 },
    ]);
    expect(part.case_radiator_support).toHaveLength(3);
  });

  const drives = (text: string) => {
    const { part, fields } = map(Case, { ...RAW, STORAGE: text });
    const bays = part.case_hard_drive_support ?? [];
    const count = (size: string) => bays.find(({ form_factor }) => form_factor === size)?.count;
    return [count("2.5"), count("3.5"), fields.includes("case_hard_drive_support")];
  };

  it.each([
    [
      "Behind Motherboard Tray: 3 x 2.5″ SSD or 1 x 3.5″ HDD + 1 x 2.5″ SSD\nBottom: 1 x 3.5″ HDD or 1 x 2.5″ SSD",
      4,
      2,
    ],
    ["3.5” HDD x 1 + 2.5” SSD x 2 or 2.5” SSD x 3", 3, 1],
    ["Behind MB Tray: 3 x 2.5” SSD\nHard Drive Cage: 2 X 3.5′′ HDD or 2.5′′ SSD", 5, 2],
    ["Bottom: 1 x 2.5” SSD & 1 x 3.5” HDD or\n2 x 2.5” SSD\nSide: 2 x 2.5″ SSD", 4, 1],
    [
      "Bottom: Up to 2 × 2.5″ SSDs,\nor 1 × 3.5″ HDD + 1 × 2.5″ SSD\n(If PSU length exceeds 150 mm:\nsupports only 1 × 2.5″ SSD)\nBehind motherboard tray: 1 × 2.5″ SSD",
      3,
      1,
    ],
    ["Right side 2 x 2.5″ SSD + back plate 2 x 3.5″ HDD (or SSD)", 4, 2],
    ["SFX PSU Mode:\n4x 2.5” SSD or 3x 2.5” SSD + 1x 3.5” HDD\nATX PSU Mode:\n2x 2.5” SSD", 4, 1],
    ["4 x 2.5″ SSD\nor 2 x 2.5″ SSD+ 2 x 3.5″ HDD", 4, 2],
    ["Behind MB Tray: 2 x 2.5″ SSDBehind the right flip panel: 2 x 2.5”SSD", 4, undefined],
  ])("counts the most drives of each size in %s", (text, small, large) => {
    expect(drives(text)).toEqual([small, large, false]);
  });

  it.each([
    ["(1) SSD x 3 + HDD x 1\n(2) SSD x 2 + HDD x 2"],
    ["Tray: 2 × 2.5″ SSD\nDrive cages: 2; each supports 1 × 3.5″ HDD + 1 × 2.5″ SSD"],
    ["2 x Drive Cage: 1 x 3.5″HDD+\n1 x 2.5″ SSD"],
  ])("does not guess the drives of %s", (text) => {
    expect(drives(text)).toEqual([undefined, undefined, true]);
  });

  it("tells the cases with the colored fans", () => {
    const raw = { ...RAW, "PRODUCT NAME": "LANCOOL III", COLOR: "Black" };
    const fans = { "MODEL NUMBER": "LANCOOL 3R-X", "INCLUDED FANS": "3 x 140mm ARGB PWM fans" };
    expect(names(map(Case, { ...raw, ...fans }))).toEqual([
      ["Lian Li LANCOOL III RGB Black", "LANCOOL 3R-X"],
    ]);
  });

  it("leaves out the accessories on the page of a case", () => {
    expect(map(Case, { "PRODUCT NAME": "LCD Kit", "MODEL NO.": "SM1" }).parts).toEqual([]);
  });
});
