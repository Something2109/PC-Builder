import { mapRecord } from "../core/run";
import AIO from "./aio";
import Case from "./case";
import { lianliSeries } from "./common";

describe("Lian Li series", () => {
  it.each([
    ["O11 DYNAMIC EVO RGB Black", "O11"],
    ["O11D MINI V2 Black", "O11"],
    ["O11 VISION COMPACT White", "O11"],
    ["LANCOOL 217 INF Black", "LANCOOL"],
    ["LANCOOL III RGB White", "LANCOOL"],
    ["Vector V100 Black", "Vector"],
    ["VECTOR U100R White", "Vector"],
    ["UNI FAN SL INFINITY 120 Black", "UNI FAN"],
    ["UNI FAN TL LCD 120 Black (3 Pack)", "UNI FAN"],
    ["HydroShift II OLED Curved 360TL Black", "HydroShift"],
    ["HydroShift LCD 360S Black", "HydroShift"],
    ["GA II Trinity SL-INF 360 Black", "Galahad"],
    ["GA II Lite 240 Black", "Galahad"],
    ["Galahad 360", "Galahad"],
    ["Edge Platinum V2 1350W Black", "EDGE"],
    ["EDGE GOLD 850 White", "EDGE"],
    ["EDGE850 Platinum Black", "EDGE"],
    ["EG1000G V2 Gold Black", "EDGE"],
    ["SP850P SFX Platinum Black", "SP"],
    ["SX1000P Platinum Black", "SX"],
    ["RS1200G Gold Black", "RS"],
    ["RB 550B Bronze Black", "RB"],
    ["A3-mATX Black", "A3"],
    ["A4-H2O Black PCIe 5.0", "A4"],
    ["B4-mATX Mesh Black", "B4"],
    ["Q58 Black PCIe 4.0", "Q58"],
    ["ODYSSEY X Black", "ODYSSEY"],
    ["SUP01 Black", "SUP01"],
    ["V3000 PLUS Black", "V3000"],
    ["ALC 360 Black", undefined],
  ])("maps %s to %s", (model, expected) => {
    expect(lianliSeries(model)).toBe(expected);
  });

  it("derives series from the final renamed name", () => {
    const aio = mapRecord("Lian Li", AIO, {
      "MODEL NAME": "GA II Lite",
      "MODEL NO.": "GA2L24RB BLACK",
      COLOR: "Black",
      "RADIATOR SIZE": "277.5mm x 119.2mm x 27mm",
      "COMPATIBLE CPU SOCKETS": "AM5",
    });
    expect(aio.parts[0].series).toBe("Galahad");

    const pcCase = mapRecord("Lian Li", Case, {
      "PRODUCT NAME": "B4-mATX Mesh",
      "MODEL NO.": "B4X/B4W",
      COLOR: "Black/ White",
      "MOTHERBOARD SUPPORT": "M-ATX",
    });
    expect(pcCase.parts.map(({ series }) => series)).toEqual(["B4", "B4"]);

    const alc = mapRecord("Lian Li", AIO, {
      "MODEL NAME": "ALC 360",
      "MODEL NO.": "ALC360B",
      COLOR: "Black",
      "RADIATOR SIZE": "394mm x 120mm x 27mm",
      "COMPATIBLE CPU SOCKETS": "AM5",
    });
    expect(alc.parts[0]).not.toHaveProperty("series");
  });
});
