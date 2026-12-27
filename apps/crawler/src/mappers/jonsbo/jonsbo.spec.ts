import { mapRecord } from "../core/run";
import { MapperSource } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";
import Mapper from "./index";

const page = "https://www.jonsbo.com/en/products/";
const img = "https://www.jonsbo.com/Upfiles/Prod_X/1.webp";
const map = (source: MapperSource, slug: string, raw: Record<string, string>) => {
  const result = mapRecord("Jonsbo", source, { url: `${page}${slug}.html`, img, ...raw });
  return { ...result, part: result.parts[0], fields: result.issues.map(({ field }) => field) };
};

it("has a file for each product", () => {
  expect(Mapper.brand).toBe("Jonsbo");
  expect(Mapper.sources.map(({ file }) => file).sort()).toEqual([
    "parts/jonsbo/aio.json",
    "parts/jonsbo/case.json",
    "parts/jonsbo/cooler.json",
    "parts/jonsbo/fan.json",
  ]);
});

const d41 = {
  Model: "D41 MESH Black",
  "Specification Model": "D41 MESH Black",
  Dimension:
    "205mm (W) * 392mm(H) *440mm(D) (Vol: 35.4L)\n*Depth does not include the PCI brackets outside the chassis, height does not include case stand\n205mm (W) * 407mm(H) * 452mm(D) (overall size)",
  Material: "0.6mm+0.7mm steel panel",
  "Drive Bay": "2.5〞SSD*3+3.5〞HDD*2",
  Motherboard: "ATX / M-ATX",
  "PCI expansion slots": "7",
  "Front I/O": "USB3.2 Gen 2 Type-C*1 / USB3.0*1/Audio & Mic*1",
  "Power supply support": "ATX / M-ATX",
  "CPU cooler support": "168mm",
  "Graphics card support": "330-400mm",
  "Fan mounting position":
    "Top 120mm*3 or 140mm*2\nRear 120*1mm\nBottom 120mm*3 or 140mm*2\nFront 120mm*1",
  "Radiator support": "Top 240/280/360*1\nRear 120*1\nBottom 240/360*1",
  Weight: "Net 6.6KG",
  "Master box": "1",
  "Whole box volume": "483mm*292mm*533mm",
};

describe("Jonsbo cases", () => {
  it("maps the D41 MESH Black like the part entered by hand", () => {
    const { part, issues, unread } = map(Case, "D41MESHBlack", d41);
    expect(unread).toEqual([]);
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["case_spec.max_graphic_card_length", "330-400mm"],
      ["external_ports", "USB3.2 Gen 2 Type-C*1 / USB3.0*1/Audio & Mic*1"],
    ]);
    expect(part).toEqual({
      part: "case",
      brand: "Jonsbo",
      name: "Jonsbo D41 MESH Black",
      code_name: "D41 MESH Black",
      url: `${page}D41MESHBlack.html`,
      image_url: img,
      case_spec: {
        width: 205,
        height: 407,
        length: 452,
        expansion_slot: 7,
        max_cooler_height: 168,
        max_graphic_card_length: 400,
      },
      case_mainboard_support: [{ form_factor: "ATX" }, { form_factor: "microATX" }],
      case_hard_drive_support: [
        { place: "Drive Bay", form_factor: "2.5", count: 3 },
        { place: "Drive Bay", form_factor: "3.5", count: 2 },
      ],
      case_psu_support: [{ psu_support: "ATX PS/2" }],
      case_fan_support: [
        { case_side: "Top", form_factor: "120", count: 3 },
        { case_side: "Top", form_factor: "140", count: 2 },
        { case_side: "Rear", form_factor: "120", count: 1 },
        { case_side: "Bottom", form_factor: "120", count: 3 },
        { case_side: "Bottom", form_factor: "140", count: 2 },
        { case_side: "Front", form_factor: "120", count: 1 },
      ],
      case_radiator_support: [
        { case_side: "Top", form_factor: "240" },
        { case_side: "Top", form_factor: "280" },
        { case_side: "Top", form_factor: "360" },
        { case_side: "Rear", form_factor: "120" },
        { case_side: "Bottom", form_factor: "240" },
        { case_side: "Bottom", form_factor: "360" },
      ],
      external_ports: [
        { type: "Peripheral", name: "USB 3.1 Type-C", count: 1 },
        { type: "Peripheral", name: "USB 3.0 Type-A", count: 1 },
      ],
    });
  });

  it("maps the new layout, with the modes and the notes of the clearances", () => {
    const { part, unread } = map(Case, "D32PROBlack", {
      Model: "D32 PRO Black",
      "Dimensions (w/o feet and other protrusions)": "384mm x 207mm x 302mm (depth/width/height)",
      "Dimensions (with feet and other protrusions)": "396mm x 207mm x 314mm (depth/width/height)",
      "Motherboard Support":
        "Mini-ITX / Micro-ATX (Regular) / Micro-ATX (Back-Connect, the chassis needs to be switched to B mode)",
      "Drive Bay":
        '2.5": up to 4, depends on other hardware configurations\n3.5": up to 2 (shared with the 2 x 2.5" mounts), depends on other hardware configurations',
      "Front IO Port": "USB3.2 Gen1 Type-A*2/USB3.2 Gen 2 Type-C*1/AUDIO*1 & MIC*1",
      FAN: "Top: 2 x 120mm / 2 x 140mm\nRear: 1 x 120mm\nBottom: 3 x 120mm / 2 x 140mm, depends on other hardware configurations",
      "Radiator support": "Top，up to 240mm",
      "ATX PS2 PSU Clearance":
        "• When the GPU is installed in the first PCI-E slot of the chassis, the maximum length of the power supply is 150mm, and the recommended length is ≤140mm\n• When the GPU is installed in the second PCI-E slot of the chassis, the maximum length of the power supply is 170mm, and the recommended length is ≤160mm\n*This mounting position depends on the motherboard, please refer to the motherboard specifications\n• When the GPU length is ≤288mm and the power compartment partition is removed, the power supply length is limited to 200mm (not compatible with 16A plugs)",
      "SFX PSU Support": "SFX / SFX-L",
      "CPU Air Cooler Clearance":
        "In A mode, the height limit is 170mm (Intel CPU) or 169mm (AMD CPU)\nIn B mode, the height limit is 164mm (Intel CPU) or 163mm (AMD CPU)",
      "GPU Clearance": "Up to 365mm",
    });
    expect(unread).toEqual([]);
    expect(part).toMatchObject({
      case_spec: {
        length: 396,
        width: 207,
        height: 314,
        max_cooler_height: 169,
        max_graphic_card_length: 365,
        max_psu_length: 200,
      },
      case_mainboard_support: [{ form_factor: "Mini-ITX" }, { form_factor: "microATX" }],
      case_psu_support: [
        { psu_support: "ATX PS/2" },
        { psu_support: "SFX" },
        { psu_support: "SFX-L" },
      ],
      case_hard_drive_support: [
        { form_factor: "2.5", count: 4 },
        { form_factor: "3.5", count: 2 },
      ],
      case_radiator_support: [{ case_side: "Top", form_factor: "240" }],
      external_ports: [
        { name: "USB 3.0 Type-A", count: 2 },
        { name: "USB 3.1 Type-C", count: 1 },
        { name: "Line-Out HD Audio Port", count: 1 },
        { name: "Mic-In HD Audio Port", count: 1 },
      ],
    });
    expect(part.case_fan_support).toHaveLength(5);
  });

  it.each([
    ["2*2.5+1*3.5", 2, 1],
    ['1×3.5",3×2.5" Or 4×2.5"', 4, 1],
    ["3.5HDD*2+2.5SSD*1 / 3.5HDD*1+2.5SSD*2", 2, 2],
    ["2.5〞SSD*2 or 2.5〞SSD*4 / 3.5〞HDD*12", 4, 12],
    ["3*2.5〞, 1*3.5〞, 2*2.5〞", 5, 1],
    ["2.5〞SSD：1\n3.5〞HDD：up to 2", 1, 2],
    ['5.25" *3, 3.5"*4, 2.5"*2', 2, 4],
    ["2.5〞SSD：up to 2\n3.5〞HDD：up to 4", 2, 4],
  ])("counts the drives of %s", (text, small, large) => {
    const { part } = map(Case, "x", { Model: "X", "Drive Bay": text });
    expect(part.case_hard_drive_support).toEqual([
      { place: "Drive Bay", form_factor: "2.5", count: small },
      { place: "Drive Bay", form_factor: "3.5", count: large },
    ]);
  });

  it("does not take the size of the screen of a case for its own", () => {
    const { part } = map(Case, "D41MESHSCREENBlack", {
      ...d41,
      Model: "D41 MESH SCREEN Black",
      Dimension: "24.6mm(W) * 131.7mm(H) * 205.3mm(L)",
      "Dimension (2)": d41.Dimension,
    });
    expect(part.case_spec).toMatchObject({ width: 205, height: 407, length: 452 });
  });

  it("reads the slots whose title has a typing error", () => {
    const { "PCI expansion slots": slots, ...raw } = d41;
    const { part } = map(Case, "T8", { ...raw, "Expansion Solt": slots });
    expect(part.case_spec).toMatchObject({ expansion_slot: 7 });
  });

  it("maps an old case whose fans can be replaced by radiators", () => {
    const { part, issues, unread } = map(Case, "umx3black", {
      Model: "UMX3 black (Window version)",
      Dimension: "188 mm(W)×358 mm(D)×365 mm(H)",
      Motherboard: "MATX,ITX",
      "Cooling system":
        "Top :1×140 mm fan (built-in)(140mm radiator can be installed );\nBack:1×120 mm fan (built-in) (120mm radiator can be installed )",
      "Fan Speed Control": "Specialized fan speed control switch",
      "CPU Cooler": "Not higher than 163 mm",
      "Front I/O Port": "USB 3.0×2,USB 2.0×2,Audio×1,MIC×1",
      "Expansion Slot": "4",
      "Power Supply": "PSII (Modular or non-modular PSU which is shorter than 160mm)",
    });
    expect([issues, unread]).toEqual([[], []]);
    expect(part).toMatchObject({
      case_spec: { width: 188, length: 358, height: 365, max_psu_length: 160 },
      case_fan_support: [
        { case_side: "Top", form_factor: "140", count: 1 },
        { case_side: "Rear", form_factor: "120", count: 1 },
      ],
      case_radiator_support: [
        { case_side: "Top", form_factor: "140" },
        { case_side: "Rear", form_factor: "120" },
      ],
      case_psu_support: [{ psu_support: "ATX PS/2" }],
      external_ports: [
        { name: "USB 3.0 Type-A", count: 2 },
        { name: "USB 2.0 Type-A", count: 2 },
        { name: "Line-Out HD Audio Port" },
        { name: "Mic-In HD Audio Port" },
      ],
    });
  });

  it("adds the two sides and reports the places without a side", () => {
    const n5 = map(Case, "N5Black", {
      Model: "N5 Black",
      Motherboard: "ITX / MATX / ATX / E-ATX / XL-ATX",
      "Front I/O Port": "USB3.2 Gen2 Type-C*1/USB3.0*1/AUDIO*1 (Headset+mic combined)",
      "Cooling System":
        "Front 120mm*2 or 140mm*2(optional) / Left 120mm*3(optional)/Right 120mm*3(optional) /\nRear 120mm*3 (built-in)-Double ball bearings 1750(±10%)RPM",
      "AIO Support": "Front 240mm*1 or 280mm*1",
    });
    expect(n5.part.case_fan_support).toContainEqual({
      case_side: "Side",
      form_factor: "120",
      count: 6,
    });
    expect(n5.part.case_radiator_support).toHaveLength(2);
    expect(n5.part.external_ports).toContainEqual({
      type: "Audio",
      name: "Line-Out/Mic-In HD Audio Port",
      count: 1,
    });
    expect(n5.issues).toEqual([
      { field: "case_mainboard_support", reason: "no matching form factor", value: "XL-ATX" },
    ]);

    const n3 = map(Case, "N3", {
      Model: "N3 Black",
      "Cooling System":
        "Hard disk compartment 100*25mm*2(built-in)-Hydraulic bearing 1600(±10%)RPM / Main board compartment\n80*25mm*2(optional)",
      "Liquid Cooler": "240/360",
      "Front I/O Port": "Type-C(20PIN)",
    });
    expect(n3.part).not.toHaveProperty("case_fan_support");
    expect(n3.part).not.toHaveProperty("external_ports");
    expect(n3.fields).toEqual([
      "case_radiator_support",
      "case_fan_support",
      "case_fan_support",
      "external_ports",
    ]);
  });

  it("leaves out a depth too small for the mainboards", () => {
    const { part, fields } = map(Case, "t03", {
      Model: "T03",
      Dimension: "466.5MM (W) *223.2MM (D)* 492MM (H)",
      Motherboard: "E-ATX / ATX / Micro-ATX / MINI-ITX",
    });
    expect(part.case_spec).toEqual({ height: 492 });
    expect(fields).toEqual(["case_spec"]);
  });

  it("maps the sizes in centimeters and the clearances in one line", () => {
    const { part, unread, issues } = map(Case, "qt01", {
      Model: "QT01 Black",
      五金材质: "侧板：0.7MM全黑化钢板",
      "Cooling Systerm":
        "Front：12CM Fan×2 (Built in) / Back：12CM Fan×1 (Built in) / Bottom：12CM Fan×1（Optional）",
      Supply: "320mm Display Card / 157mm CPU Cooler",
    });
    expect([issues, unread]).toEqual([[], []]);
    expect(part.case_spec).toEqual({ max_graphic_card_length: 320, max_cooler_height: 157 });
    expect(part.case_fan_support).toEqual([
      { case_side: "Front", form_factor: "120", count: 2 },
      { case_side: "Rear", form_factor: "120", count: 1 },
      { case_side: "Bottom", form_factor: "120", count: 1 },
    ]);
  });

  it("does not add the fans of the back to those of the rear", () => {
    const { part, fields } = map(Case, "X400CGV2Whtie", {
      Model: "X400CG V2 Whtie",
      FAN: "Side：3*120mm;\nBack：2*120mm；Rear：2*120mm; Bottom:3*120mm",
    });
    expect(part.case_fan_support).toContainEqual({
      case_side: "Rear",
      form_factor: "120",
      count: 2,
    });
    expect(fields).toEqual(["case_fan_support"]);
  });

  it("corrects the typing errors of the names", () => {
    const name = (Model: string) => map(Case, "x", { Model }).part.code_name;
    expect(name("X400CG V2 Whtie")).toBe("X400CG V2 White");
    expect(name("D31  MESH SCREEN White")).toBe("D31 MESH SCREEN White");
  });
});

describe("Jonsbo air coolers", () => {
  it("maps a cooler with one fan", () => {
    const { part, issues, unread } = map(Cooler, "PISAA5Grey", {
      Model: "PISA A5 ARGB Grey",
      Dimensions: "120mm(L)*75mm(W)*153mm(H)",
      "Heatpipe size": "Φ6mm*5 PCS",
      "D-TDP": "265W",
      "Fan Dimensions": "120mm* 120mm* 25mm",
      "Fan Speed": "800 -1850RPM(±10%)",
      "Fan Air Flow": "81.27CFM(MAX)",
      "Fan Air Pressure": "2.23mmH2O(MAX)",
      "Fan Noise Level": "36.8dB(A) (MAX)",
      "Fan Bearing Type": "FDB bearing",
      "Fan MTTF": "≥50000h @25℃",
      Connector: "FAN 4Pin PWM\nARGB 3PIN",
      "Rated Current": "Fan 0.28A LED 0.36A",
      "Rated Voltage": "Fan 12V LED 5V",
      "Power Consumption": "Fan 3.36W LED 1.8W",
      "Scope of Application": "INTEL: LGA 1700/1200/115X/1851\nAMD: AM4/AM5",
      "Net Weight": "670g",
    });
    expect([issues, unread]).toEqual([[], []]);
    expect(part).toMatchObject({
      part: "cooler",
      name: "Jonsbo PISA A5 ARGB Grey",
      radiator_spec: { length: 120, width: 75, height: 153 },
      fan_spec: {
        form_factor: "120",
        length: 120,
        width: 120,
        height: 25,
        voltage: 12,
        speed: 1850,
        airflow: 81.27,
        noise: 36.8,
        static_pressure: 2.23,
        bearing: "Fluid dynamic",
        connector: "4 pin",
        rgb: "3 pin 5V Addressable RGB",
      },
    });
    expect(part.cpu_block_socket?.map(({ socket }) => socket)).toEqual([
      "LGA1700",
      "LGA1200",
      "LGA1150",
      "LGA1151",
      "LGA1155",
      "LGA1156",
      "LGA1851",
      "AM4",
      "AM5",
    ]);
  });

  it("keeps what two different fans have in common", () => {
    const { part, fields } = map(Cooler, "CR-3000V2Black", {
      Model: "CR-3000V2 Black",
      "Fan Dimensions": "120mm* 120mm* 25mm（Fan 1）\n120mm*120mm*25mm（Fan 2）",
      "Fan Speed": "800-1800(±10%)RPM (Fan 1)\n600-1500(±10%)RPM (Fan 2)",
      Connector: "4PIN PWM / LED 3PIN ARGB（Fan 1）\nPWM 4PIN（Fan 2）",
      "Rated Voltage": "12V LED 5V（Fan 1）\n12V（Fan 2）",
      "Scope of Application": "INTEL: LGA 115X/1200/1700/1851\nAMD: AM4/AM5",
    });
    expect(part.fan_spec).toEqual({
      form_factor: "120",
      length: 120,
      width: 120,
      height: 25,
      count: 2,
      voltage: 12,
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(fields).toEqual(["fan_spec"]);

    const mixed = map(Cooler, "HX6280White", {
      Model: "HX6280 White",
      "Fan Dimensions": "130mm* 130mm* 25mm（130mm FAN）\n120mm*120mm*25mm（120mm FAN）",
      Connector: "FAN 4PIN PWM",
      "Scope of Application": "AMD: AM4/AM5",
    });
    expect(mixed.part.fan_spec).toEqual({ height: 25, count: 2, connector: "4 pin" });
  });

  it("does not choose between the fans of two sizes", () => {
    const { part, fields, unread } = map(Cooler, "HX7280", {
      Model: "HX7280",
      "Overall Dimensions": "140 * 155 *160 mm",
      "Heatsink set size": "140 * 127 * 160mm",
      "Fan size": "140 * 140 * 25mm *2",
      "Fan size (2)": "120 * 120 * 25mm *1",
      "Fan Speed(14cm)": "700-1800RPM±10%",
      "Fan Speed(L.N.A 12cm)": "1100RPM±10%",
      "Connector/Pin Type": "4 PIN PWM",
      Bearing: "FDB Bearing",
      "Max. input power(12cm)": "2.4W",
      "Socket compatibility": "Intel LGA1200/115X/1700/2011, AMD AM4/AM5",
      Note: "L.N.A= Low Noise Adaptor",
    });
    expect(unread).toEqual([]);
    expect(fields).toEqual(["fan_spec", "radiator_spec"]);
    expect(part.fan_spec).toEqual({ bearing: "Fluid dynamic", connector: "4 pin" });
  });

  it("maps an old page, whose height is not the one of a tower", () => {
    const { part, unread, fields } = map(Cooler, "cr101red", {
      Model: "CR-101 Red",
      Dimensions: "127mm(H)* 120mm(W)* 158mm(L)",
      "Size of Fan": "120mm* 120mm* 25mm",
      "Number of Hear Pipe": "4 PCS* φ6",
      Voltage: "12V",
      Connector: "PWM 4PIN",
      "Fan Speed": "600-1600RPM±10%",
      "Noise Level": "18-26.0Dba",
      Weight: "625g",
      "Platform Support": "Intel LGA775/1150/1151/1155/1156,AMD AM2/AM2+/AM3/AM3+/AM4/FM1/FM2/FM2+",
      "Input Power": "≤ 135W",
    });
    expect(unread).toEqual([]);
    expect(fields).toEqual(["radiator_spec"]);
    expect(part.radiator_spec).toEqual({ width: 120 });
    expect(part.fan_spec).toMatchObject({ speed: 1600, noise: 26, voltage: 12 });
    expect(part.cpu_block_socket).toHaveLength(13);
  });

  it("skips the coolers of other things than processors", () => {
    const other = (Model: string, raw: Record<string, string>) =>
      map(Cooler, "x", { Model, ...raw });
    for (const { skipped, issues, unread } of [
      other("M.2-6 Red", { Application: "2280 SSD", Color: "Red" }),
      other("NF-2 ARGB Black", { "Fan Speed": "600 -3600RPM(±10%)" }),
      other("VF-1", { "Size of Fan": "80mm*15mm*3PCS" }),
    ]) {
      expect([skipped, issues, unread]).toEqual([true, [], []]);
    }
    expect(other("CR-9", { "Fan Speed": "1500RPM" })).toMatchObject({
      skipped: true,
      fields: ["cpu_block_socket"],
    });
  });
});

describe("Jonsbo liquid coolers", () => {
  it("maps the radiator, the fans and the pump", () => {
    const { part, issues, unread } = map(AIO, "TW2240ProCOLOR", {
      Model: "TW2-240 Pro COLOR",
      "Specification Model": "ANGELEYES TW2-240 Pro COLOR",
      "product type": "Integrated water cooling",
      Size: "Pump：91mm*80mm*61mm；radiator：274mm*120mm*27mm；Fan：120mm*120mm*25mm",
      "Fan Air Flow": "25.5-62.8CFM(each)",
      "Fan Bearing": "Hydraulic",
      "Fan Speed": "700-1500rpm(±10%)",
      "Fan Connector": "4PIN PWM",
      "Fan Noise Level": "18.1-29.5Dba(max)",
      "Pump Power Consumption": "3.6W",
      "Pump Noise Level": "＜30Dba",
      "Pump Working Voltage": "12V DC",
      "Radiator Material": "Aluminum",
      "Pump Speed": "2500rpm（±10%）",
      "Platform support":
        "Intel LGA1200/115x/775/1366/2011; AMD 754/939/AM2(+)/AM3(+)/AM4/FM1/FM2(+)",
    });
    expect(unread).toEqual([]);
    expect(issues.map(({ field, value }) => [field, value])).toEqual([
      ["fan_spec.bearing", "Hydraulic"],
      ["cpu_block_socket", "754"],
      ["cpu_block_socket", "939"],
    ]);
    expect(part).toMatchObject({
      part: "aio",
      name: "Jonsbo TW2-240 Pro COLOR",
      radiator_spec: {
        form_factor: "240",
        length: 274,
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
        speed: 1500,
        airflow: 62.8,
        noise: 29.5,
        connector: "4 pin",
      },
      pump_spec: { length: 91, width: 80, height: 61, voltage: 12, wattage: 3.6 },
    });
    expect(part.cpu_block_socket?.map(({ socket }) => socket)).toEqual(
      expect.arrayContaining(["LGA2011-3", "AM2", "AM2+", "AM3+", "FM1", "FM2", "FM2+"])
    );
  });

  it("maps joined fans, and the sockets written 17XX", () => {
    const { part, fields, unread } = map(AIO, "TX-360CG", {
      Model: "TX-360CG",
      Size: "Pump：142.5mm*108mm*105.5mm；radiator：397mm*120mm*27mm；Fan：362mm*123mm*28mm",
      "Fan Speed": "700rpm~2400 rpm(±10%)",
      "Fan Connector": "FAN 4PIN PWM / LED 3PIN ARGB / USB 9PIN",
      "Platform support": "Intel LGA1200/115X/17XX/1851; AMD AM4/AM5",
      "Refresh rate": "60Hz",
      "Screen size": "Pump：6.67″ / Fan：11.2″",
    });
    expect(unread).toEqual([]);
    expect(fields).toEqual(["fan_spec"]);
    expect(part.fan_spec).toEqual({
      form_factor: "120",
      height: 28,
      count: 3,
      speed: 2400,
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(part.cpu_block_socket).toContainEqual({ socket: "LGA1700" });
  });

  it("maps a round pump and the Chinese labels", () => {
    const round = map(AIO, "TF2-360SC", {
      Model: "TF2-360SC(BI)",
      Size: "Pump：59.5mm(H)*75mm(Φ)；radiator：397mm*120mm*27mm",
      "Pump Connector": "4PIN PWM",
    });
    expect(round.part.pump_spec).toEqual({ height: 59.5, control_connector: "4 pin" });
    expect(round.part.radiator_spec).toMatchObject({ form_factor: "360", length: 397 });

    const old = map(AIO, "tw120rgb", {
      Model: "TW-120RGB",
      水泵速度: "2500±10%",
      水泵噪音: "30.5Dba",
      水泵扬程: "2.7M",
      冷排水道: "12PCS",
    });
    expect(old.unread).toEqual([]);
    expect(old.part.pump_spec).toEqual({ head_pressure: 2.7 });
  });
});

describe("Jonsbo fans", () => {
  it("maps the two models of a page, with their joined frames", () => {
    const { parts, unread, fields } = map(Fan, "ZC-360BBRV2", {
      Model: "ZC-360B/BR V2",
      "Specification Model": "ZC-360B V2",
      "Specification Model (2)": "ZC-360BR V2",
      Dimension: "362mm（L）*123mm（W）*28mm（H）",
      "Dimension (2)": "362mm（L）*123mm（W）*28mm（H）",
      Speed: "700-2400rpm（±10%）",
      "Speed (2)": "700-1800rpm(±10%)",
      "Air Flow": "21.46-62.40 CFM",
      "Air Flow (2)": "19.46-44.5 CFM",
      "Static pressure": "0.49-2.46 mmH2O",
      "Static pressure (2)": "0.29-1.71 mmH2O",
      "Noise Level": "21.3-37.3 dB（A）",
      "Noise Level (2)": "17.3-31.6 dB（A）",
      Voltage: "FAN DC12V\nLED 5V",
      "Voltage (2)": "FAN DC12V\nLED 5V",
      Connector: "PWM 4PIN\nARGB 3PIN\nUSB 9PIN",
      Bearing: "Double ball bearings",
      "Input Power (3)": "5V/350mA",
      "Screen size": "11.2″",
    });
    expect(unread).toEqual([]);
    expect(fields).toEqual(["fan_spec", "fan_spec"]);
    const shared = {
      form_factor: "120",
      height: 28,
      count: 3,
      voltage: 12,
      bearing: "Ball",
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    };
    expect(parts).toMatchObject([
      {
        part: "fan",
        name: "Jonsbo ZC-360B V2",
        code_name: "ZC-360B V2",
        fan_spec: { ...shared, speed: 2400, airflow: 62.4, noise: 37.3, static_pressure: 2.46 },
      },
      {
        name: "Jonsbo ZC-360BR V2",
        code_name: "ZC-360BR V2",
        fan_spec: { ...shared, speed: 1800, airflow: 44.5, noise: 31.6, static_pressure: 1.71 },
      },
    ]);
  });

  it("maps a pack of single fans", () => {
    const { part, issues } = map(Fan, "ZF120", {
      Model: "ZF-120(3 in 1)",
      Dimension: "120mm（L）*120mm（W）*25mm（H）",
      Voltage: "FAN DC12V\nLED 5V",
      Connector: "FAN 1*4P\nLED 1*3P",
      "Static pressure": "0.42-1.27 mmH20",
    });
    expect(issues).toEqual([]);
    expect(part.fan_spec).toEqual({
      form_factor: "120",
      length: 120,
      width: 120,
      height: 25,
      count: 3,
      voltage: 12,
      static_pressure: 1.27,
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
  });

  it("does not choose between two connectors", () => {
    const { part, fields } = map(Fan, "12020", { Model: "12020", Connector: "1*3Pin+1*4Pin" });
    expect(part.fan_spec).toEqual({ count: 1 });
    expect(fields).toEqual(["fan_spec.connector"]);
    const single = map(Fan, "SL120C", { Model: "SL-120C", Connector: "FAN/LED 3PIN" });
    expect(single.part.fan_spec).toEqual({ count: 1, connector: "3 pin" });
  });

  it("tells the connector of the light from the one of the fan", () => {
    const { part, issues } = map(Fan, "fr502argb", {
      Model: "FR-502 ARGB",
      Connector: "3P(RGB)+4P(PWM)",
    });
    expect(issues).toEqual([]);
    expect(part.fan_spec).toEqual({
      count: 1,
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
  });

  it("maps a set of several frames sold in two colours", () => {
    const { parts, fields } = map(Fan, "ZA11Black-White-", {
      Model: "ZA11 Black(White)",
      Dimension: "360: 362mm(L)*123mm(W)*28mm(H)\n240: 242mm(L)*123mm(W)*28mm(H)",
      Speed:
        "360B(W): 700-2400 RPM（±10%）\n360BR(WR): 700-1800 RPM（±10%）\n240B(W): 700-2400 RPM（±10%）",
      Voltage: "FAN DC12V\nLED 5V",
      Connector: "PWM 4PIN\nARGB 3PIN",
      "Model No.": "AS10 Black（White）",
      Dimensions: "154mm(L)*60mm(W)*16.5mm(H)",
    });
    expect(parts.map(({ code_name }) => code_name)).toEqual(["ZA11 Black", "ZA11 White"]);
    expect(parts[0].fan_spec).toEqual({
      form_factor: "120",
      height: 28,
      voltage: 12,
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(fields).toEqual(["fan_spec"]);
  });
});

it("reads the radiators of the newer cases, under another name", () => {
  const { part, unread } = map(Case, "D33WOODWhite", {
    Model: "D33 WOOD White",
    Version: "WOOD White",
    "Radiator Clearance": "Top：240mm / 360mm*1",
    "N.W.": "6.7kg",
    "G.W.": "8.1kg",
  });
  expect(part.case_radiator_support).toEqual([
    { case_side: "Top", form_factor: "240" },
    { case_side: "Top", form_factor: "360" },
  ]);
  expect(unread).toEqual([]);
});

it("leaves out the finishes and the fan controller of a case", () => {
  const { unread } = map(Case, "X400PROGray", {
    Model: "X400 PRO Gray",
    X400: "ABS engineering plastic housing with metallic finish coating (2H hardness).",
    "X400 PRO": "Aluminum alloy housing.",
    Governor: "3-port / 3-speed fancontroller (built-in)",
  });
  expect(unread).toEqual([]);
});
