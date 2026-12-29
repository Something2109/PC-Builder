import { Products } from "@pc-builder/shared/part";

import { mapRecord } from "../core/run";
import AIO from "./aio";
import Case from "./case";
import { thermalrightSeries } from "./common";
import Cooler from "./cooler";
import Fan from "./fan";
import PSU from "./psu";

describe("Thermalright series", () => {
  it.each([
    ["dual-towers, phantom-spirit", "Phantom Spirit 140", Products.COOLER, "Phantom Spirit"],
    [
      "dual-towers, peerless-assassin-series",
      "Peerless Assassin 120",
      Products.COOLER,
      "Peerless Assassin",
    ],
    ["axp, low-profile", "AXP120-X67", Products.COOLER, "AXP"],
    ["low-profile, si", "SI-100", Products.COOLER, "SI"],
    ["single-tower-cooling, ta-series", "TA120 EX", Products.COOLER, "TA"],
    ["single-tower-cooling, true-spirit-series", "TRUE Spirit 120", Products.COOLER, "TRUE Spirit"],
    ["hr, single-tower-cooling", "HR-02 Plus", Products.COOLER, "HR"],
    ["aro-series, single-tower-cooling", "ARO-M14G", Products.COOLER, "ARO"],
    ["frozen-warframe, hydro-cooling", "Frozen Warframe 360", Products.AIO, "Frozen Warframe"],
    ["hydro-cooling, levita-vision", "Levita Vision 360", Products.AIO, "Levita Vision"],
    ["system-fan, fan-tl-c", "TL-C12C", Products.FAN, "TL-C"],
    ["system-fan, fan-tl-rs", "TL-RS12", Products.FAN, "TL-RS"],
    ["system-fan, fan-tl", "TL-8015W", Products.FAN, "TL"],
    ["system-fan, fan-tr", "TR-FDB-800", Products.FAN, "TR"],
    ["system-fan, fan-ty", "TY-147ASQ", Products.FAN, "TY"],
    ["case-m16, pc-cases", "TR-M16 BLACK", Products.CASE, "M16"],
    ["case-a30, pc-cases", "TR-A30 Vision WHITE", Products.CASE, "A30"],
    ["kg", "KG-1200-W", Products.PSU, "KG"],
    ["power-supply-tp", "TP-1350-W", Products.PSU, "TP"],
    ["power-suppoly-tg", "TG-850", Products.PSU, "TG"],
    ["cpu-heatsink-archive", "SilverArrow SB-E Extreme", Products.COOLER, "Silver Arrow"],
    ["cpu-heatsink-archive", "VenomousX RT Rev.SB-E", Products.COOLER, "Venomous"],
    ["cpu-heatsink-archive", "Macho120", Products.COOLER, "Macho"],
    ["cpu-heatsink-archive", "COGAGE TRUE Spirit 1366", Products.COOLER, "TRUE Spirit"],
    ["cpu-heatsink-archive", "IFX-14", Products.COOLER, undefined],
    ["cpu-heatsink-archive", "Archon SB-E", Products.COOLER, undefined],
    ["cpu-heatsink-archive", "TRUE Black Rev.C", Products.COOLER, undefined],
    ["cpu-heatsink-archive", "COGAGE ARROW", Products.COOLER, undefined],
    ["water-cooling-archive", "Turbo Right 240", Products.AIO, undefined],
    ["fan-archive", "X-Silent 120", Products.FAN, undefined],
    ["ram-cooler", "HR-07", Products.COOLER, "HR"],
  ])("maps %s / %s (%s) to %s", (category, model, product, expected) => {
    expect(thermalrightSeries(category, model, product)).toBe(expected);
  });

  it("reads Category without leaving it unread across product mappers", () => {
    const cooler = mapRecord("Thermalright", Cooler, {
      Model: "Peerless Assassin 120 SE",
      Category: "dual-towers, peerless-assassin-series",
      Intel: "LGA1700",
    });
    expect(cooler.parts[0].series).toBe("Peerless Assassin");
    expect(cooler.unread).toEqual([]);

    const aio = mapRecord("Thermalright", AIO, {
      Model: "Frozen Warframe 360 BLACK",
      Category: "frozen-warframe, hydro-cooling",
      Intel: "LGA1700",
    });
    expect(aio.parts[0].series).toBe("Frozen Warframe");
    expect(aio.unread).toEqual([]);

    const fan = mapRecord("Thermalright", Fan, {
      Model: "TL-C12C",
      Category: "system-fan, fan-tl-c",
      "Fan Rated Speed": "1550 RPM",
    });
    expect(fan.parts[0].series).toBe("TL-C");
    expect(fan.unread).toEqual([]);

    const psu = mapRecord("Thermalright", PSU, {
      Model: "TG-850",
      Category: "power-suppoly-tg",
      Wattage: "850W",
    });
    expect(psu.parts[0].series).toBe("TG");
    expect(psu.unread).toEqual([]);

    const pcCase = mapRecord("Thermalright", Case, {
      Model: "TR-M16 BLACK",
      Category: "case-m16, pc-cases",
    });
    expect(pcCase.parts[0].series).toBe("M16");
    expect(pcCase.unread).toEqual([]);
  });
});

it("names the line of an archived Frozen Notte from its model", () => {
  expect(thermalrightSeries("water-cooling-archive", "Frozen Notte 240 WHITE ARGB")).toBe(
    "Frozen Notte"
  );
});
