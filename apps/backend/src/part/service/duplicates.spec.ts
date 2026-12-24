import { Products } from "@pc-builder/shared/part";

import { DuplicateFinder, Identity } from "./duplicates";

const cpu = (name: string, code_name: string, more: Partial<Identity> = {}): Identity => ({
  part: Products.CPU,
  brand: "Intel",
  name,
  code_name,
  ...more,
});

const find = (stored: Identity[], part: Identity, others: Identity[] = []) => {
  const finder = new DuplicateFinder<Identity>([part, ...others]);
  stored.forEach((item) => finder.add(item));
  return finder.find(part)?.reason;
};

describe("DuplicateFinder", () => {
  const part = cpu("Intel Core i5-12400F Processor", "i5-12400F");

  it("finds the same code name, however it is written", () => {
    expect(find([cpu("Anything", "I5 12400f")], part)).toBe("code name");
  });

  it("finds a part entered by hand with another code name", () => {
    expect(find([cpu("Core™ i5-12400F", "BX8071512400F", { brand: null })], part)).toBe("name");
    expect(find([cpu("i5-12400F", "BX8071512400F")], part)).toBe("name");
  });

  it("finds the same page", () => {
    const url = "https://www.intel.com/i5-12400f";
    const stored = cpu("Alder Lake 6 cores", "x", { url: "http://intel.com/i5-12400F/" });
    expect(find([stored], { ...part, url })).toBe("url");
  });

  it("keeps the parts that are different", () => {
    expect(find([cpu("Intel Core i5-12400", "i5-12400")], part)).toBeUndefined();
    expect(find([cpu(part.name, "x", { brand: "Other" })], part)).toBeUndefined();
    expect(find([cpu(part.name, "x", { part: Products.GPU })], part)).toBeUndefined();
    expect(find([cpu("GA-7VTXH", "GA-7VTXH")], cpu("GA-7VTXH+", "GA-7VTXH+"))).toBeUndefined();
  });

  it("tells apart the parts of the import with the same name or page", () => {
    const url = "https://intel.com/i5-3230m";
    const bga = cpu("Intel Core i5-3230M", "i5-3230M (BGA1023)", { url });
    const pga = cpu("Intel Core i5-3230M", "i5-3230M (PGA988)", { url });
    expect(find([bga], pga, [bga])).toBeUndefined();
    expect(find([bga, pga], pga, [bga])).toBe("code name");
  });
});
