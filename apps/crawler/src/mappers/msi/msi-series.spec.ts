import { Products } from "@pc-builder/shared/part";

import { mapRecord } from "../core/run";
import { msiSeries } from "./common";
import Mainboard from "./mainboard";
import SSD from "./ssd";

describe("MSI series", () => {
  it.each([
    ["MEG Z790 GODLIKE MAX", Products.MAIN, "MEG"],
    ["MEG Ai1000P PCIE5", Products.PSU, "MEG"],
    ["MPG Z590 GAMING CARBON WIFI", Products.MAIN, "MPG"],
    ["MPG GUNGNIR 110R WHITE", Products.CASE, "MPG"],
    ["MAG CORELIQUID I360", Products.AIO, "MAG"],
    ["MAG B760 TOMAHAWK WIFI", Products.MAIN, "MAG"],
    ["SPATIUM M570 PRO PCIe 5.0 NVMe M.2 FROZR", Products.SSD, "SPATIUM"],
    ['SPATIUM S270 SATA 2.5"', Products.SSD, "SPATIUM"],
    ["M480 PRO PCIe 4.0 NVMe M.2", Products.SSD, undefined],
    ["M390 NVMe M.2", Products.SSD, undefined],
    ["M390 NVMe M.2", Products.MAIN, undefined],
    ["GeForce RTX 4080 SUPER 16G SUPRIM X", Products.GRAPHIC_CARD, "SUPRIM"],
    ["GeForce RTX 4080 EXPERT", Products.GRAPHIC_CARD, "EXPERT"],
    ["GeForce RTX 5080 VANGUARD", Products.GRAPHIC_CARD, "VANGUARD"],
    ["GeForce RTX 2080 Ti LIGHTNING", Products.GRAPHIC_CARD, "LIGHTNING"],
    ["GeForce RTX 4070 VENTUS 2X 12G OC", Products.GRAPHIC_CARD, "VENTUS"],
    ["Radeon RX 6650 XT MECH 2X 8G OC", Products.GRAPHIC_CARD, "MECH"],
    ["Radeon RX 580 ARMOR", Products.GRAPHIC_CARD, "ARMOR"],
    ["GeForce RTX 3080 SEA HAWK X 10G LHR", Products.GRAPHIC_CARD, "SEA HAWK"],
    ["GeForce RTX 4060 AERO ITX 8G", Products.GRAPHIC_CARD, "AERO"],
    ["GeForce RTX 5070 SHADOW", Products.GRAPHIC_CARD, "SHADOW"],
    ["GeForce RTX 5070 INSPIRE", Products.GRAPHIC_CARD, "INSPIRE"],
    ["GeForce RTX 4070 Ti GAMING TRIO WHITE 12G", Products.GRAPHIC_CARD, "GAMING"],
    ["Z790 GAMING PRO WIFI", Products.MAIN, "GAMING"],
    ["PRO Z790-A MAX WIFI", Products.MAIN, "PRO"],
    ["Z590-A PRO", Products.MAIN, "PRO"],
    ["B560M PRO-VDH WIFI", Products.MAIN, "PRO"],
    ["Creator 400M PRO", Products.CASE, undefined],
    ["Z790 PROJECT ZERO", Products.MAIN, undefined],
    ["Creator 400M", Products.CASE, undefined],
    ["Creator TRX40", Products.MAIN, undefined],
    ["Z790-S01", Products.MAIN, undefined],
    ["WS WRX80", Products.MAIN, undefined],
    ["GeForce RTX 3090 Ti BLACK TRIO 24G", Products.GRAPHIC_CARD, undefined],
    ["GeForce RTX 3060 Ti TWIN FAN 8G LHR", Products.GRAPHIC_CARD, undefined],
    ["Radeon RX 5700 XT EVOKE OC", Products.GRAPHIC_CARD, undefined],
    ["N730K-2GD3H/LPV1", Products.GRAPHIC_CARD, undefined],
    ["MSI NVIDIA CMP 30HX MINER XS", Products.GRAPHIC_CARD, undefined],
  ])("maps %s (%s) to %s", (name, product, expected) => {
    expect(msiSeries(name, product)).toBe(expected);
  });

  it("applies mainboard-only rules and does not guess SSD series through the record mappers", () => {
    const board = mapRecord("MSI", Mainboard, {
      Model: "PRO Z790-A MAX WIFI",
      Chipset: "Intel Z790",
    });
    expect(board.parts[0].series).toBe("PRO");

    const ssd = mapRecord("MSI", SSD, { Model: "M480 PRO PCIe 4.0 NVMe M.2" });
    expect(ssd.parts[0].series).toBeUndefined();

    const spatium = mapRecord("MSI", SSD, {
      Model: "SPATIUM M570 PRO PCIe 5.0 NVMe M.2 FROZR",
    });
    expect(spatium.parts[0].series).toBe("SPATIUM");
  });
});
