import { Products } from "@pc-builder/shared/part";
import { PartMatcher } from "@pc-builder/shared/retailer/matcher";

// The parts are from the catalog. The names of the shops are made up, in their style.
const part = (brand: string, name: string, code_name = name) => ({
  id: code_name,
  brand,
  name,
  code_name,
});

const CATALOG = {
  [Products.CPU]: [
    part("Intel", "Intel® Core™ i5-12400 Processor", "i5-12400"),
    part("Intel", "Intel® Core™ i5-12400F Processor", "i5-12400F"),
    part("AMD", "AMD Ryzen 7 5800X", "100-000000063"),
    part("AMD", "AMD Ryzen 7 5800XT", "100-000001582"),
  ],
  [Products.GRAPHIC_CARD]: [
    part("MSI", "MSI GeForce RTX™ 4070 VENTUS 2X 12G OC", "GeForce RTX 4070 VENTUS 2X 12G OC"),
    part(
      "MSI",
      "MSI GeForce RTX™ 4070 VENTUS 2X WHITE 12G OC",
      "GeForce RTX 4070 VENTUS 2X WHITE 12G OC"
    ),
    part("Asus", "Asus DUAL-RTX4060TI-O16G-EVO", "DUAL-RTX4060TI-O16G-EVO"),
    part("Gigabyte", "Gigabyte AORUS GeForce RTX™ 4080 16GB MASTER", "GV-N4080AORUS-M-16GD"),
  ],
  [Products.MAIN]: [
    part("Gigabyte", "Gigabyte B760M DS3H DDR4 (rev. 1.0)", "B760M-DS3H-DDR4-REV-10"),
    part("Gigabyte", "Gigabyte A520M K V2 (rev. 1.0)", "A520M-K-V2-REV-10"),
    part("Gigabyte", "Gigabyte A520M K V2 (rev. 1.1)", "A520M-K-V2-REV-11"),
    part("Asus", "Asus ROG STRIX B650E-I GAMING WIFI", "ROG-STRIX-B650E-I-GAMING-WIFI-MODEL"),
  ],
  [Products.RAM]: [
    part(
      "G.Skill",
      "Trident Z5 DDR5 32GB (16GBx2) 6400MT/s CL32 F5-6400J3239G16GX2-TZ5S",
      "F5-6400J3239G16GX2-TZ5S"
    ),
  ],
  [Products.SSD]: [
    part("Lexar", "NQ710 NVMe SSD 2TB", "NQ710 2TB"),
    part("MSI", "MSI SPATIUM M371 NVMe M.2", "SPATIUM M371 NVMe M.2"),
  ],
  [Products.PSU]: [
    part("Gigabyte", "Gigabyte GP-UD850GM", "GP-UD850GM"),
    part("MSI", "MSI MAG A1250GL PCIE5", "MAG A1250GL PCIE5"),
    part("Asus", "Asus ROG STRIX 1200W Platinum", "ROG-STRIX-1200P-GAMING"),
    part("Thermalright", "Thermalright TP-850", "TP-850"),
    part("Thermalright", "Thermalright TP-850-W", "TP-850-W"),
  ],
  [Products.FAN]: [
    part("Jonsbo", "Jonsbo SL-120B", "SL-120B"),
    part("Jonsbo", "Jonsbo ZF-120B", "ZF-120B"),
    part("Jonsbo", "Jonsbo ZF-120B(3 in 1)", "ZF-120B(3 in 1)"),
    part("Thermalright", "Thermalright TL-S12W X3", "TL-S12W X3"),
  ],
  [Products.CASE]: [
    part("Deepcool", "CH780", "R-CH780-BKADE41-G-1"),
    part("Deepcool", "CH780 WH", "R-CH780-WHADE41-G-1"),
  ],
};

const find = (product: keyof typeof CATALOG, name: string) =>
  new PartMatcher(product, CATALOG[product]).match(name);

describe("PartMatcher", () => {
  it.each([
    [Products.CPU, "CPU Intel Core i5-12400F (Up to 4.4GHz, 6 nhân 12 luồng, 18MB)", "i5-12400F"],
    [Products.CPU, "Bộ vi xử lý Intel Core i5 12400 - Tray", "i5-12400"],
    [Products.CPU, "CPU Ryzen 7 5800X", "100-000000063"],
    [
      Products.GRAPHIC_CARD,
      "Card màn hình MSI RTX 4070 Ventus 2X 12GB OC GDDR6X",
      "GeForce RTX 4070 VENTUS 2X 12G OC",
    ],
    [
      Products.GRAPHIC_CARD,
      "VGA MSI GeForce RTX4070 VENTUS 2X TRẮNG 12G OC",
      "GeForce RTX 4070 VENTUS 2X WHITE 12G OC",
    ],
    [
      Products.GRAPHIC_CARD,
      "Card đồ họa Asus Dual RTX 4060 Ti O16G EVO",
      "DUAL-RTX4060TI-O16G-EVO",
    ],
    [
      Products.GRAPHIC_CARD,
      "VGA Gigabyte RTX 4080 AORUS MASTER 16GB (GV-N4080AORUS M-16GD)",
      "GV-N4080AORUS-M-16GD",
    ],
    [Products.MAIN, "Mainboard Gigabyte B760M-DS3H DDR4", "B760M-DS3H-DDR4-REV-10"],
    [Products.MAIN, "Mainboard Gigabyte A520M K V2 rev 1.1", "A520M-K-V2-REV-11"],
    [
      Products.MAIN,
      "Bo mạch chủ ASUS ROG Strix B650E-I Gaming Wi-Fi",
      "ROG-STRIX-B650E-I-GAMING-WIFI-MODEL",
    ],
    [
      Products.RAM,
      "RAM G.Skill Trident Z5 32GB (2x16GB) 6400 F5-6400J3239G16GX2-TZ5S",
      "F5-6400J3239G16GX2-TZ5S",
    ],
    [Products.SSD, "Ổ cứng SSD Lexar NQ710 2TB (PCIe Gen4x4)", "NQ710 2TB"],
    [Products.PSU, "Nguồn máy tính MSI MAG A1250GL PCIE5", "MAG A1250GL PCIE5"],
    [
      Products.PSU,
      "Nguồn máy tính Asus ROG Strix 1200W Platinum (ROG-STRIX-1200P3-GAMING)",
      "ROG-STRIX-1200P-GAMING",
    ],
    [Products.PSU, "Nguồn máy tính Thermalright 850W TP-850 80 Plus Platinum", "TP-850"],
    [Products.PSU, "Nguồn Thermalright TR-TP850-W 850W 80 Plus Platinum", "TP-850-W"],
    [
      Products.PSU,
      "Nguồn Asus ROG STRIX 1200W 80 Plus Platinum - Full Modular",
      "ROG-STRIX-1200P-GAMING",
    ],
    [Products.FAN, "Fan case Thermalright 3 in 1 TL-S12W X3", "TL-S12W X3"],
    [Products.FAN, "Fan case Thermalright TL-S12W (3 Fan)", "TL-S12W X3"],
    [Products.FAN, "Quạt tản nhiệt Jonsbo SL-120B", "SL-120B"],
    [Products.FAN, "Fan case Jonsbo SL-120B", "SL-120B"],
    [Products.FAN, "Quạt Jonsbo ZF-120B", "ZF-120B"],
    [Products.FAN, "Bộ 3 quạt Jonsbo ZF-120B", "ZF-120B(3 in 1)"],
    [Products.FAN, "Quạt Jonsbo ZF-120B (3 Pack)", "ZF-120B(3 in 1)"],
    [Products.CASE, "Vỏ case Deepcool CH780 White", "R-CH780-WHADE41-G-1"],
    [Products.CASE, "Vỏ case Deepcool CH780 WH (Màu Trắng)", "R-CH780-WHADE41-G-1"],
  ] as const)("%s: %s", (product, name, id) => {
    expect(find(product, name).match?.id).toBe(id);
  });

  it.each([
    ["a letter more", Products.CPU, "CPU Intel Core i5-12400T"],
    ["another edition", Products.GRAPHIC_CARD, "VGA MSI RTX 4070 VENTUS 2X 12G OC Pink"],
    ["an edition after the name", Products.PSU, "Nguồn MSI MAG A1250GL PCIE5 (Trắng)"],
    ["a longer code", Products.PSU, "Nguồn Gigabyte GP-UD850GM-A"],
    ["a word after the code", Products.PSU, "Nguồn Gigabyte GP-UD850GM PG5"],
    ["an edition for companies", Products.MAIN, "Mainboard Asus ROG STRIX B650E-I GAMING WIFI/CSM"],
    ["a revision the part does not give", Products.PSU, "Nguồn Gigabyte GP-UD850GM (rev. 2.0)"],
    ["a slot more", Products.GRAPHIC_CARD, "VGA Asus DUAL-RTX4060TI-O16G-EVO-SSD"],
    ["a longer code of a memory", Products.RAM, "RAM G.Skill F5-6400J3239G16GX2-TZ5SW"],
    ["an unknown word", Products.MAIN, "Mainboard Gigabyte B760M DS3H DDR4 GEN5"],
    ["a capacity the part does not give", Products.SSD, "SSD MSI SPATIUM M371 NVMe M.2 (1TB)"],
    ["another capacity", Products.SSD, "SSD Lexar NQ710 1TB"],
    ["a used one", Products.CPU, "CPU Intel Core i5-12400F (Cũ)"],
    ["another brand", Products.PSU, "Nguồn Corsair A1250GL MAG PCIE5"],
    ["another revision", Products.MAIN, "Mainboard Gigabyte B760M DS3H DDR4 (rev. 2.0)"],
    ["a pack of a fan", Products.FAN, "Quạt Jonsbo SL-120B (3 in 1)"],
    ["a power supply of another power", Products.PSU, "Nguồn Thermalright TP-850 750W"],
    ["a grade without its label", Products.PSU, "Nguồn Thermalright TP-850 Gold"],
    ["a word before the grade", Products.PSU, "Nguồn Thermalright TP-850 Neo 80 Plus"],
    ["a plus version", Products.PSU, "Nguồn Thermalright TP-850 Plus"],
    ["a box by its count", Products.FAN, "Quạt Jonsbo SL-120B (x3)"],
    ["a set of a fan", Products.FAN, "Bộ 3 quạt Jonsbo SL-120B"],
    ["a fan of another color", Products.FAN, "Quạt Jonsbo SL-120B WH"],
    ["nothing known", Products.CPU, "Quạt mini để bàn"],
  ] as const)("does not match %s", (_, product, name) => {
    expect(find(product, name).match).toBeNull();
  });

  it("lets a person choose between the revisions", () => {
    const { match, candidates } = find(Products.MAIN, "Mainboard Gigabyte A520M K V2");

    expect(match).toBeNull();
    expect(candidates.map(({ part }) => part.id).sort()).toEqual([
      "A520M-K-V2-REV-10",
      "A520M-K-V2-REV-11",
    ]);
  });

  it("proposes the closest part first", () => {
    const { candidates } = find(Products.GRAPHIC_CARD, "VGA MSI RTX 4070 VENTUS 2X 12G OC Pink");

    expect(candidates[0].part.id).toBe("GeForce RTX 4070 VENTUS 2X 12G OC");
  });
});
