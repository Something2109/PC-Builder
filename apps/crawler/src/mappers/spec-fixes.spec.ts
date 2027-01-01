import { Infos } from "@pc-builder/shared/part";

import { mapRecord } from "./core/run";
import { MapperSource } from "./core/types";
import DeepcoolAIO from "./deepcool/aio";
import KingstonRAM from "./kingston/ram";
import LianliAIO from "./lianli/aio";
import LianliFan from "./lianli/fan";
import MsiAIO from "./msi/aio";
import MsiPSU from "./msi/psu";
import ThermalrightCooler from "./thermalright/cooler";

const map = (source: MapperSource, raw: Record<string, unknown>): any[] =>
  mapRecord("test", source, raw).parts;

describe("Thermalright coolers", () => {
  const cooler = (extra: Record<string, unknown>) =>
    map(ThermalrightCooler, { Model: "AXP-100", Category: "axp, low-profile", ...extra })[0];

  it.each([
    ["AM2/AM2 /AM3/AM3 /FM1/FM2/FM /FM2", ["AM2", "AM2+", "AM3", "AM3+", "FM1", "FM2", "FM2+"]],
    ["AM2 / AM2 / AM3", ["AM2", "AM2+", "AM3"]],
    ["AM4/AM5", ["AM4", "AM5"]],
  ])("reads the plus signs which %s lost", (AMD, expected) => {
    const part = cooler({ AMD });
    expect(part[Infos.CPU_BLOCK_SOCKET].map(({ socket }: any) => socket).sort()).toEqual(
      [...expected].sort()
    );
  });

  it("takes the height with the fan when the page tells it", () => {
    const Dimension = "L121 mm x W105 mm x H44 mm";
    const Intro = "Total height is only 58mm (2.28 inches) including the TY-100 fan.";
    expect(cooler({ Dimension, Intro })[Infos.RADIATOR_SPEC].height).toBe(58);
    expect(cooler({ Dimension })[Infos.RADIATOR_SPEC].height).toBe(44);
    const heatsink = "heasink total height is 70.2 mm.";
    expect(cooler({ Dimension, Intro: heatsink })[Infos.RADIATOR_SPEC].height).toBe(44);
  });
});

it("does not save a registered Kingston module as a DIMM", () => {
  const [part] = map(KingstonRAM, {
    url: "https://www.kingston.com/en/memory/gaming/kingston-fury-renegade-pro-ddr5-rdimm-memory",
    Model: "Kingston FURY Renegade Pro DDR5 RDIMM",
    Capacities: "Singles: 16GB",
    Dimensions: "133.35mm x 31.25mm x 3.80mm",
  });
  expect(part[Infos.RAM_SPEC].form_factor).toBeUndefined();
});

it("reads the form factor of an MSI PSU from its cross section", () => {
  const [part] = map(MsiPSU, {
    Model: "MAG A600DN",
    "Dimensions (DxWxH)": "150mm x 140mm x 86mm / 5.91 x 5.51 x 3.39 inches",
  });
  expect(part[Infos.PSU_SPEC]).toMatchObject({ form_factor: "ATX PS/2", width: 150 });
});

it.each([
  ["95 x 95 x 83.53 mm", { width: 95, length: 95, height: 83.53 }],
  ["Φ70x46 mm", { width: 70, length: 70, height: 46 }],
  ["41±0.2*47.6±0.2mm", {}],
])("reads the MSI pump block of %s", (text, expected) => {
  const [part] = map(MsiAIO, {
    Model: "MAG CORELIQUID I360",
    "Block Dimensions (WxDxH)": text,
  });
  const { width, length, height } = part[Infos.PUMP_SPEC] ?? {};
  expect({ width, length, height }).toEqual(expected);
});

it("reads the ARGB cable of a Lian Li fan", () => {
  const fan = (extra: Record<string, unknown>) =>
    map(LianliFan, {
      "MODEL NO.": "12CL1B",
      "FAN SIZE": "120 x 120 x 28mm",
      "FAN SPEED": "200~2100 RPM",
      ...extra,
    })[0][Infos.FAN_SPEC].rgb;
  expect(fan({ "INCLUDED ACCESSORIES": "Screws,\n5V 3-Pin ARGB Cable ×1" })).toBe(
    "3 pin 5V Addressable RGB"
  );
  expect(fan({ "LED COLOR": "ARGB" })).toBeUndefined();
});

it("puts the long side of a Lian Li radiator in the length", () => {
  const [part] = map(LianliAIO, {
    "MODEL NO.": "ACL360B",
    "SOCKET SUPPORT": "AM5",
    "RADIATOR SIZE": "360mm: 120 x 360 x 27mm",
    "FAN SIZE": "120 x 120 x 25mm",
  });
  expect(part[Infos.RADIATOR_SPEC]).toMatchObject({ form_factor: "360", length: 360, width: 120 });
});

it("does not take the frame of three Deepcool fans as the size of one", () => {
  const [part] = map(DeepcoolAIO, {
    Model: "LE360 INF GT",
    "Product Name": "LE360 INF GT",
    "Fan Dimensions": "360×120×25 mm(L×W×H)",
  });
  expect(part[Infos.FAN_SPEC]).toMatchObject({ form_factor: "120", height: 25 });
  expect(part[Infos.FAN_SPEC].length).toBeUndefined();
});
