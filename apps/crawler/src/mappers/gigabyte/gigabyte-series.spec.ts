import { mapRecord } from "../core/run";
import { gigabyteSeries } from "./helpers";
import Mainboard from "./mainboard";
import PSU from "./psu";

describe("Gigabyte series", () => {
  it.each([
    ["Z790 AORUS XTREME X ICE", "AORUS"],
    ["AORUS WATERFORCE X II 360", "AORUS"],
    ["AORUS C300 GLASS", "AORUS"],
    ["AORUS Gen5 14000 SSD 1TB", "AORUS"],
    ["AORUS RGB Memory DDR5 32GB (2x16GB) 6000MT/s", "AORUS"],
    ["GeForce RTX 4070 Ti SUPER AI TOP 16G", "AI TOP"],
    ["Radeon PRO W7900 Dual Slot AI TOP 48G", "AI TOP"],
    ["AI TOP 100E SSD 1TB", "AI TOP"],
    ["TRX50 AERO D (rev. 1.1)", "AERO"],
    ["GeForce RTX 4070 Ti SUPER AERO OC 16G", "AERO"],
    ["B550 VISION D (rev. 1.0)", "VISION"],
    ["GeForce RTX 3070 VISION OC 8G (rev. 2.0)", "VISION"],
    ["VISION DRIVE 1TB", "VISION"],
    ["DESIGNARE Memory 64GB (2x32GB) 3200MT/s", "DESIGNARE"],
    ["GeForce RTX 4070 Ti EAGLE OC 12G (rev. 2.0)", "EAGLE"],
    ["Radeon RX 6600 EAGLE 8G", "EAGLE"],
    ["GeForce RTX 4090 WINDFORCE V2 24G (rev. 1.0 / 1.1)", "WINDFORCE"],
    ["GeForce GTX 1050 Windforce OC 2G", "WINDFORCE"],
    ["GeForce RTX 4080 16GB GAMING", "GAMING"],
    ["B660 GAMING X DDR4 (rev. 1.0)", "GAMING"],
    ["GA-AX370-Gaming K5 (rev. 1.x)", "GAMING"],
    ["Radeon RX 560 Gaming OC 4G (rev. 2.0)", "GAMING"],
    ["AORUS GeForce RTX 4090 GAMING", "AORUS"],
    ["Z690 UD DDR4 (rev. 1.x)", "UD"],
    ["B550 UD AC (rev. 1.0/1.1)", "UD"],
    ["GIGABYTE UD PRO SSD 1TB", "UD"],
    ["UD PRO 512GB", "UD"],
    ["GP-UD1600PM PG5", "UD"],
    ["GP-UD850GM-A PG5", "UD"],
    ["GP-UD750GM", "UD"],
    ["GA-EP45T-UD3LR (rev. 1.1)", undefined],
    ["GA-HA65M-UD3H-B3 (rev. 1.0)", undefined],
    ["GA-GC330UD (rev. 1.0)", undefined],
    ["GV-N580UD-15I (rev. 2.0)", undefined],
    ["GV-N26UD-896M (rev. 2.0)", undefined],
    ["B650M DS3H (rev. 1.3)", undefined],
    ["GP-P650SS", undefined],
    ["P650B", undefined],
    ["GIGABYTE HORUS AX1", undefined],
    ["GIGABYTE M30 SSD 1TB", undefined],
    ["XTC700", undefined],
    ["GC-WIFI7 1.0", undefined],
  ])("maps %s to %s", (name, expected) => {
    expect(gigabyteSeries(name)).toBe(expected);
  });

  it("sets series on mainboards and PSUs through the record mappers", () => {
    const board = mapRecord("Gigabyte", Mainboard, {
      Model: "Z790 UD AX 1.0/1.1",
      CPU: "LGA1700 socket",
    });
    expect(board.parts[0].series).toBe("UD");

    const oldBoard = mapRecord("Gigabyte", Mainboard, {
      Model: "GA-HA65M-UD3H-B3 (rev. 1.0)",
      CPU: "LGA1155 socket",
    });
    expect(oldBoard.parts[0]).not.toHaveProperty("series");

    const psu = mapRecord("Gigabyte", PSU, {
      Model: "GP-UD1000GM PG5",
      Type: "Intel Form Factor ATX 12V v3.0",
      "Output Capacity": "1000W",
      Dimensions: "150 x 140 x 86 mm",
    });
    expect(psu.parts[0].series).toBe("UD");
  });
});
