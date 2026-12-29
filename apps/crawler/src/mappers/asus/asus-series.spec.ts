import { Products } from "@pc-builder/shared/part";

import { mapRecord } from "../core/run";
import { asusSeries } from "./common";
import graphicCards from "./graphic-card";
import mainboards from "./mainboard";

describe("ASUS series", () => {
  it.each([
    ["ROG Strix GeForce RTX 4080 SUPER 16GB GDDR6X OC Edition", Products.GRAPHIC_CARD, "ROG Strix"],
    ["ROG-STRIX-RTX3080-O10G-V2-GAMING", Products.GRAPHIC_CARD, "ROG Strix"],
    ["ROG MAXIMUS Z790 FORMULA", Products.MAIN, "ROG Maximus"],
    ["ROG CROSSHAIR X670E HERO", Products.MAIN, "ROG Crosshair"],
    ["ROG RAMPAGE V EDITION 10", Products.MAIN, "ROG Rampage"],
    ["ROG Zenith Extreme Alpha", Products.MAIN, "ROG Zenith"],
    ["ROG Ryujin III 360 ARGB Extreme White Edition", Products.AIO, "ROG Ryujin"],
    ["ROG RYUO III 360 ARGB", Products.AIO, "ROG Ryuo"],
    ["ROG-THOR-1200P2-GAMING", Products.PSU, "ROG Thor"],
    ["ROG-LOKI-1200T-SFX-L-GAMING", Products.PSU, "ROG Loki"],
    ["ROG Hyperion GR701", Products.CASE, "ROG Hyperion"],
    ["ROG Astral GeForce RTX 5090", Products.GRAPHIC_CARD, "ROG Astral"],
    ["ROG Matrix Platinum", Products.GRAPHIC_CARD, "ROG Matrix"],
    ["ROG Z11", Products.CASE, "ROG"],
    ["ROG Herculx Graphics Card Holder", undefined, "ROG"],
    ["TUF-RTX4070TIS-O16G-OG-GAMING", Products.GRAPHIC_CARD, "TUF Gaming"],
    ["TUF3-GTX1660TI-A6G-GAMING", Products.GRAPHIC_CARD, "TUF Gaming"],
    ["TUF Gaming Z790-PRO WIFI", Products.MAIN, "TUF Gaming"],
    ["TUF Gaming LC II 240 ARGB", Products.AIO, "TUF Gaming"],
    ["ProArt X870E-Creator WiFi", Products.MAIN, "ProArt"],
    ["ProArt PA602", Products.CASE, "ProArt"],
    ["PRIME X870-P-CSM", Products.MAIN, "Prime"],
    ["Prime LC 240 ARGB", Products.AIO, "Prime"],
    ["DUAL-RTX4070-12GD6-EVO", Products.GRAPHIC_CARD, "Dual"],
    ["ASUS Dual GeForce GTX 1630 4GB GDDR6", Products.GRAPHIC_CARD, "Dual"],
    ["ASUS Phoenix GeForce RTX 3050 EVO 8GB GDDR6", Products.GRAPHIC_CARD, "Phoenix"],
    ["PH-GTX1650-4GD6-P", Products.GRAPHIC_CARD, "Phoenix"],
    ["PH-RX550-4G-EVO", Products.GRAPHIC_CARD, "Phoenix"],
    ["PH-GTX1650-4GD6-P", Products.MAIN, undefined],
    ["KO GeForce RTX 3060 OC Edition", Products.GRAPHIC_CARD, "KO"],
    ["KO-RTX3070-8G-GAMING", Products.GRAPHIC_CARD, "KO"],
    ["ASUS Turbo GeForce RTX 3070 Ti", Products.GRAPHIC_CARD, "Turbo"],
    ["ASUS Turbo Test Board", Products.MAIN, undefined],
    ["Pro WS WRX90E-SAGE SE", Products.MAIN, "Pro WS"],
    ["Pro H610M-CT2 D4-CSM", Products.MAIN, "Pro"],
    ["Pro Q570M-C/CSM", Products.MAIN, "Pro"],
    ["Pro H610M-CT2 D4-CSM", Products.CASE, undefined],
    ["EX-B760M-V5 D4-CSM", Products.MAIN, "Expedition"],
    ["EX H510M-V3", Products.MAIN, "Expedition"],
    ["EX-B760M-V5 D4-CSM", Products.GRAPHIC_CARD, undefined],
    ["B760M-AYW PRO WIFI-CSM", Products.MAIN, "AYW"],
    ["Z790-AYW OC WIFI", Products.MAIN, "AYW"],
    ["ASUS A23 Case", Products.CASE, undefined],
    ["AP-850G", Products.PSU, undefined],
    ["RTX3050-6G-LP-BRK", Products.GRAPHIC_CARD, undefined],
    ["RTX4080-O16G-NOCTUA", Products.GRAPHIC_CARD, undefined],
    ["Z790 GAMING WIFI7", Products.MAIN, undefined],
    ["B450M-DRAGON", Products.MAIN, undefined],
    ["H110M-F", Products.MAIN, undefined],
    ["H81M-K", Products.MAIN, undefined],
  ])("maps %s (%s) to %s", (name, product, expected) => {
    expect(asusSeries(name, product)).toBe(expected);
  });

  it("sets product-specific series through the record mappers", () => {
    const gpu = mapRecord("ASUS", graphicCards[0], {
      Model: "PH-GTX1650-4GD6-P",
      Dimensions: "174 x 126 x 39 mm",
    });
    expect(gpu.parts[0].series).toBe("Phoenix");

    const board = mapRecord("ASUS", mainboards[0], {
      Model: "EX-B760M-V5 D4-CSM",
      CPU: "Intel Socket LGA1700",
    });
    expect(board.parts[0].series).toBe("Expedition");

    const proBoard = mapRecord("ASUS", mainboards[0], {
      Model: "Pro H610M-C D4-CSM",
      CPU: "Intel Socket LGA1700",
    });
    expect(proBoard.parts[0].series).toBe("Pro");
  });
});
