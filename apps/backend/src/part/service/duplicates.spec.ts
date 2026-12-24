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

  it("finds a name with the brand in another place", () => {
    const stored = cpu("AMD 6th Gen PRO A12 8800B APU", "x", { brand: "AMD" });
    const amd = cpu("6th Gen AMD PRO A12-8800B APU", "PRO A12-8800B", { brand: "AMD" });
    expect(find([stored], amd)).toBe("name");
  });

  it("does not mix up two brands with the same code name", () => {
    const board = (brand: string, code: string) =>
      cpu("B760M GAMING", code, { brand, part: Products.MAIN });
    const msi = board("MSI", "B760M GAMING");
    const gigabyte = board("Gigabyte", "GIGABYTE B760M GAMING");
    expect(find([board("Gigabyte", "B760M-GAMING")], gigabyte, [msi])).toBe("name");
    expect(find([board("Gigabyte", "B760M-GAMING")], msi, [gigabyte])).toBeUndefined();
  });

  it("finds a stored part that has the code name of one part and the name of another", () => {
    const psu = (name: string, code: string) => cpu(name, code, { brand: "ASUS" });
    const plain = psu("ROG STRIX 1000G", "ROG-STRIX-1000G");
    const cable = psu("ROG STRIX 1000W (16-pin)", "ROG STRIX 1000W (16-pin)");
    const stored = psu("Asus ROG STRIX 1000W (16-pin)", "ROG-STRIX-1000G");
    expect(find([stored], plain, [cable])).toBe("code name");
    expect(find([stored], cable, [plain])).toBe("name");
  });

  it("tells by the page which part a stored one is", () => {
    const psu = (name: string, code: string, page: string) =>
      cpu(name, code, { brand: "ASUS", url: `https://rog.asus.com/${page}/` });
    const plain = psu("ROG-STRIX-1000G", "ROG-STRIX-1000G", "rog-strix-1000g-model");
    const cable = psu("ROG STRIX 1000W", "ROG STRIX 1000W", "rog-strix-1000g");
    const finder = new DuplicateFinder<Identity>([plain, cable]);
    const stored = psu("Asus ROG STRIX 1000W", "ROG-STRIX-1000G", "rog-strix-1000g");
    finder.add(stored);
    expect(finder.find(cable)).toEqual({ of: stored, reason: "name" });
    expect(finder.find(plain)).toEqual({ of: stored, reason: "code name", isOther: true });

    const free = new DuplicateFinder<Identity>([plain, cable]);
    free.add({ ...stored, code_name: "ROG_STRIX_1000G" });
    expect(free.find(plain)).toBeUndefined();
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
