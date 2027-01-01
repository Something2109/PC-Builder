import { standardName } from "@pc-builder/shared/part";

describe("standardName", () => {
  const cases: [string, string | null | undefined, string][] = [
    ["Intel® Pentium® Processor E5500", "Intel", "Intel Pentium E5500"],
    ["Intel Core 7 processor 240H", undefined, "Intel Core 7 240H"],
    ["LT520 WH", "Deepcool", "Deepcool LT520 White"],
    ["GeForce GTX 1630", "NVIDIA", "NVIDIA GeForce GTX 1630"],
    ["ASUS ROG STRIX XF 120", "Asus", "Asus ROG STRIX XF 120"],
    ["MSI MAG FORGE 320R AIRFLOW / WHITE", "MSI", "MSI MAG FORGE 320R AIRFLOW White"],
    ["AMD Ryzen 7 4700G (OEM Only)", "AMD", "AMD Ryzen 7 4700G (OEM Only)"],
    ["64-bit Intel Xeon", "Intel", "Intel 64-bit Xeon"],
    ["6th Gen AMD PRO A12-8800B APU", "AMD", "AMD 6th Gen PRO A12-8800B"],
    ["AMD A10-7850K APU Processor", "AMD", "AMD A10-7850K"],
    ["AMD A10-7850K APU AMD", "AMD", "AMD A10-7850K"],
    ["Intel Core(TM) i5-12400 Processors", "Intel", "Intel Core i5-12400"],
    ["Intel(R) Core(TM) © 5 ( )", "Intel", "Intel Core 5"],
    ["AMD Ryzen 5 ((TM)) (Processor)", "AMD", "AMD Ryzen 5"],
    ["Core(TM) Ultra 7", null, "Core Ultra 7"],
    ["Intel Intel Xeon", "Intel", "Intel Xeon"],
    ["G.SKILL Trident Z5", "G.Skill", "G.Skill Trident Z5"],
    ["GxSkill Trident Z5", "G.Skill", "G.Skill GxSkill Trident Z5"],
    ["O11 Dynamic LIAN LI", "Lian Li", "Lian Li O11 Dynamic"],
    ["AMD64 Athlon", "AMD", "AMD AMD64 Athlon"],
    ["Intel Processor", "Intel", "Intel Processor"],
    ["Intel® Processor", "Intel", "Intel Processor"],
    ["ASUS Processor", "Asus", "Asus Processor"],
    ["AMD APU", "AMD", "AMD APU"],
    ["Processor", "Intel", "Intel Processor"],
    ["Processor", undefined, "Processor"],
    ["APU", undefined, "APU"],
    ["Intel®", "Intel", "Intel"],
    ["ASUS", "Asus", "Asus"],
    ["CH260 BK", "Deepcool", "Deepcool CH260 Black"],
    ["D41 MESH black", "Jonsbo", "Jonsbo D41 MESH Black"],
    ["D41 MESH (white)", "Jonsbo", "Jonsbo D41 MESH (White)"],
    ["D41 MESH (BK)", "Jonsbo", "Jonsbo D41 MESH (Black)"],
    ["Case WH/BK", "Jonsbo", "Jonsbo Case White/Black"],
    ["R-LT520-WHAMNF-G-1", "Deepcool", "Deepcool R-LT520-WHAMNF-G-1"],
    ["TL-G12RB", "Thermalright", "Thermalright TL-G12RB"],
    ["F3-1866C9D-16GSR", "G.Skill", "G.Skill F3-1866C9D-16GSR"],
    ["LS720-WH", "Deepcool", "Deepcool LS720-WH"],
    ["  ® ™ ( )  ", "MSI", ""],
    ["", "MSI", ""],
  ];

  it.each(cases)("%s (%s) -> %s", (name, brand, expected) => {
    const result = standardName(name, brand);
    expect(result).toBe(expected);
    expect(standardName(result, brand)).toBe(result);
  });

  it("keeps other words' case and leaves names alone without a brand", () => {
    expect(standardName("ROG STRIX XF 120 white")).toBe("ROG STRIX XF 120 White");
    expect(standardName("MAG FORGE 320R / WHITE", "")).toBe("MAG FORGE 320R White");
    expect(standardName("Case White / Black", "MSI")).toBe("MSI Case White / Black");
  });
});

describe("standardName with a part number", () => {
  it.each([
    [
      "LT520 WH",
      "Deepcool",
      "R-LT520-WHAMNF-G-1",
      "aio",
      "Deepcool LT520 White R-LT520-WHAMNF-G-1",
    ],
    ["GA II Lite 240 Black", "Lian Li", "GA2L24PB", "aio", "Lian Li GA II Lite 240 Black GA2L24PB"],
    ["Ryzen 5 PRO 3600", "AMD", "100-000000029", "cpu", "AMD Ryzen 5 PRO 3600 100-000000029"],
    [
      "GeForce RTX 3060 GAMING 8G",
      "Gigabyte",
      "GV-N3060GAMING-8GD-REV-10",
      "graphic_card",
      "Gigabyte GeForce RTX 3060 GAMING 8G GV-N3060GAMING-8GD",
    ],
    [
      "Dual RTX 3060 8GB",
      "Asus",
      "DUAL-RTX3060-O8G",
      "graphic_card",
      "Asus Dual RTX 3060 8GB DUAL-RTX3060-O8G",
    ],
    ["ROG STRIX Z370-F", "Asus", "ROG-STRIX-Z370-F-MODEL", "mainboard", "Asus ROG STRIX Z370-F"],
    ["MAG A750BE", "MSI", "MAG A750BE", "psu", "MSI MAG A750BE"],
  ])("%s", (name, brand, code, part, expected) => {
    const result = standardName(name, brand, code, part);
    expect(result).toBe(expected);
    expect(standardName(result, brand, code, part)).toBe(expected);
  });
});
