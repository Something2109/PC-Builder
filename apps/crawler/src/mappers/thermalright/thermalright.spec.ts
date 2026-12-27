import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";
import PSU from "./psu";

const map = (source: MapperSource, raw: Record<string, string>) => {
  const result = mapRecord("Thermalright", source, {
    url: "https://www.thermalright.com/product/x/",
    img: "https://www.thermalright.com/1.png",
    ...raw,
  });
  return { ...result, part: result.parts[0], fields: result.issues.map(({ field }) => field) };
};

const FAN = {
  Fan: "TL-N12-R9 V2",
  "Fan - Dimension": "L120 mm x W120 mm x H25 mm",
  "Fan - Rated Speed": "2400 RPM±10% (MAX)",
  "Fan - Noise Level": "33.3 dBA",
  "Fan - Air Flow": "85.35 CFM (MAX)",
  "Fan - Air Pressure": "2.95 mm H2O (MAX)",
  "Fan - Ampere": "0.3 A",
  "Fan - Connector": "4 Pin (PWM Fan connector)",
  "Fan - Bearing Type": "S-FDB Bearing",
};
const FAN_SPEC = {
  form_factor: "120",
  length: 120,
  width: 120,
  height: 25,
  speed: 2400,
  noise: 33.3,
  airflow: 85.35,
  static_pressure: 2.95,
  bearing: "Fluid dynamic",
  connector: "4 pin",
};

describe("Thermalright coolers", () => {
  it("maps an air cooler", () => {
    const { part, issues, unread } = map(Cooler, {
      Model: "Assassin X 120-A Dark",
      Intel: "LGA115X/1200/1700/1851",
      AMD: "AM4/AM5",
      Dimension: "L120 mm x W46 mm x H151 mm",
      "Heat pipes": "6 mm heatpipe x 4 units",
      ...FAN,
    });
    expect(part).toMatchObject({
      name: "Thermalright Assassin X 120-A Dark",
      code_name: "Assassin X 120-A Dark",
      radiator_spec: { length: 120, width: 46, height: 151 },
      fan_spec: FAN_SPEC,
    });
    expect(part.cpu_block_socket).toHaveLength(9);
    expect([issues, unread]).toEqual([[], []]);
  });

  it("only keeps what two different fans share", () => {
    const { part, fields } = map(Cooler, {
      Model: "Phantom Spirit 140 Digital WHITE",
      Intel: "LGA1700/1851",
      Dimension: "L153 mm x W140 mm x H166 mm",
      ...FAN,
      "Fan 2": "TL-N14DW-R7",
      "Fan 2 - Dimension": "L140 mm x W140 mm x H27 mm",
      "Fan 2 - Connector": "4 Pin (PWM Fan connector)",
    });
    expect(part.fan_spec).toEqual({ connector: "4 pin", count: 2 });
    expect(fields).toEqual(["fan_spec"]);
  });

  it("leaves out the coolers of memory and drives", () => {
    const { parts, issues, unread } = map(Cooler, {
      Model: "HR-10 2280 PRO Digital WHITE",
      Category: "ssd-cooler",
      Dimension: "L90.3 mm x W26 mm x H51 mm",
    });
    expect([parts, issues, unread]).toEqual([[], [], []]);
  });

  it("keeps a processor cooler without its sockets", () => {
    const { part, fields } = map(Cooler, {
      Model: "Assassin X 90 SE V2",
      Category: "assassin-x-series, single-tower-cooling",
      Dimension: "L94 mm x W52 mm x H118 mm",
    });
    expect(part.radiator_spec).toEqual({ length: 94, width: 52, height: 118 });
    expect(fields).toEqual(["cpu_block_socket"]);
  });

  it("reads the size of an old cooler apart from the one of its fan", () => {
    const { part } = map(Cooler, {
      Model: "Venomous X RT",
      Intel: "LGA1366 / 1156 / 775",
      Size: "Length 127mm x Width 63mm x Height 160mm",
      Dimension: "120*120*25mm",
    });
    expect(part.radiator_spec).toEqual({ length: 127, width: 63, height: 160 });
  });

  it("maps a liquid cooler, whose fans can be joined", () => {
    const { part, fields, unread } = map(AIO, {
      Model: "Levita Vision 360 UB ARGB BLACK",
      Intel: "LGA1700/1851",
      AMD: "AM5",
      "Pump Dimensions": "L69 mm x W76 mm x H92 mm",
      "Radiator Fimensions": "L402 mm x W120 mm x H27 mm",
      "Pump Rated Voltage": "12V DC",
      "Pump Power Consumption": "3.0W (MAX)",
      Connector: "4 PIN PWM",
      "ARGB Connector": "3 PIN 5V",
      Radiator: "Aluminum",
      ...FAN,
      "Fan - Dimension": "L360 mm x W120 mm x H25 mm",
      "Fan - Air Flow": "71.5*3 CFM (MAX)",
      "Fan - ARGB Connector": "3 PIN 5V",
    });
    expect(part).toMatchObject({
      radiator_spec: {
        form_factor: "360",
        length: 402,
        width: 120,
        height: 27,
        material: "Alluminium",
      },
      pump_spec: { length: 69, width: 76, height: 92, voltage: 12, wattage: 3 },
      fan_spec: { form_factor: "120", height: 25, count: 3, airflow: 71.5 },
    });
    expect(part.pump_spec).toMatchObject({
      control_connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(part.fan_spec).not.toHaveProperty("length");
    expect(fields).toEqual(["fan_spec"]);
    expect(unread).toEqual([]);
  });
});

describe("Thermalright fans", () => {
  it("maps a fan and a box of three", () => {
    expect(map(Fan, { Model: "TL-N12-R9 V2", ...FAN }).part.fan_spec).toEqual({
      ...FAN_SPEC,
      count: 1,
    });
    const box = map(Fan, { Model: "TL-S12 X3", ...FAN, "Fan - ARGB Connector": "3 PIN 5V" });
    expect(box.part.fan_spec).toMatchObject({ count: 3, rgb: "3 pin 5V Addressable RGB" });
  });

  it("maps an old one, with other names and sides", () => {
    const { part, unread } = map(Fan, {
      Model: "TY-147ASQ",
      "Fan Dimension": "L140 mm x H140 mm x W25 mm",
      "Fan Speed": "300 – 1300 RPM (PWM)",
      "Sound Level": "16 – 22 dBA",
      Airflow: "14.42 – 62.5 CFM",
      Question: "How?",
    });
    expect(part.fan_spec).toEqual({
      form_factor: "140",
      length: 140,
      width: 140,
      height: 25,
      count: 1,
      speed: 1300,
      noise: 22,
      airflow: 62.5,
    });
    expect(unread).toEqual([]);
  });

  it("reads a size without letters", () => {
    const { part, unread } = map(Fan, {
      Model: "TR-FDB-800",
      Dimension: "120*120*25mm",
      "Fan Speed": "800 RPM",
    });
    expect(part.fan_spec).toMatchObject({ form_factor: "120", height: 25 });
    expect(unread).toEqual([]);
  });

  it("leaves out what is not a fan", () => {
    expect(map(Fan, { Model: "Ultra 120 Series Fan Cover", Remark: "When" }).parts).toEqual([]);
  });
});

it("maps a power supply, whose wide side is the one of its standard", () => {
  const psu = (Dimension: string, size: string) =>
    map(PSU, {
      Model: "KG-750",
      Dimension,
      Wattage: "750W",
      Efficiency: "80 PLUS GOLD",
      Modular: "Full-ModularInput Voltage：100-240Vac",
      "Filter Power Size": size,
    });
  const atx = psu("L150 mm x W140 mm x H86 mm±5 mm", "ATX");
  expect(atx.part.psu_spec).toEqual({
    wattage: 750,
    efficiency: "80 PLUS Gold",
    form_factor: "ATX PS/2",
    width: 150,
    length: 140,
    height: 86,
    modular: "Full-Modular",
  });
  expect([atx.issues, atx.unread]).toEqual([[], []]);
  expect(psu("L100 mm x W125 mm x H64 mm±1 mm", "SFX").part.psu_spec).toMatchObject({
    width: 125,
    length: 100,
    height: 64,
  });
});

it("maps a case", () => {
  const { part, unread } = map(Case, {
    Model: "TR-M16 BLACK",
    Dimension: "449 x 222 x 415 mm (LxWxH)",
    Materials: "SPCC + Tempered Glass",
    "Motherboard Support": "Micro-ATX / Mini-ITX",
    "3.5″ Drive Bays": "2",
    "2.5″ Drive Bays": "1",
    "PCIe Slots": "7",
    "Fan Support":
      "Top：120 mm x3/140 mm x2/Bottom：120 mm x3 / Side : 120 mm x2 / Rear : 120mm x1",
    "Radiator Support": "Rear : 120 mm / Top : 120 / 240 / 360 mm",
    "CPU Cooler Height Limit": "180 mm",
    "GPU Length Limit": "380 mm",
    "Power Supply Type": "160 mm ATX",
  });
  expect(part).toMatchObject({
    case_spec: {
      length: 449,
      width: 222,
      height: 415,
      expansion_slot: 7,
      max_cooler_height: 180,
      max_graphic_card_length: 380,
      max_psu_length: 160,
    },
    case_mainboard_support: [{ form_factor: "microATX" }, { form_factor: "Mini-ITX" }],
    case_fan_support: [
      { case_side: "Top", form_factor: "120", count: 3 },
      { case_side: "Top", form_factor: "140", count: 2 },
      { case_side: "Bottom", form_factor: "120", count: 3 },
      { case_side: "Side", form_factor: "120", count: 2 },
      { case_side: "Rear", form_factor: "120", count: 1 },
    ],
    case_radiator_support: [
      { case_side: "Rear", form_factor: "120" },
      { case_side: "Top", form_factor: "120" },
      { case_side: "Top", form_factor: "240" },
      { case_side: "Top", form_factor: "360" },
    ],
    case_hard_drive_support: [
      { place: "Drive Bay", form_factor: "3.5", count: 2 },
      { place: "Drive Bay", form_factor: "2.5", count: 1 },
    ],
    case_psu_support: [{ psu_support: "ATX PS/2" }],
  });
  expect(unread).toEqual([]);
});
