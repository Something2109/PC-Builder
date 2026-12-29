import { generateSlug, generateUniqueSlug } from "@pc-builder/shared/part";

describe("generateSlug", () => {
  it("keeps distinguishing tokens and strips trademarks and the word processor", () => {
    expect(generateSlug("Intel® Core™ i5-12400F Processor")).toBe("intel-core-i5-12400f");
    expect(generateSlug("AMD Ryzen 5 PRO 8645HS")).toBe("amd-ryzen-5-pro-8645hs");
    expect(generateSlug("GeForce RTX 3080 (12GB)")).toBe("geforce-rtx-3080-12gb");
    expect(generateSlug("Brand(R) Chip(TM) ©")).toBe("brand-chip");
  });

  it("expands plus signs into words", () => {
    expect(generateSlug("AM3+")).toBe("am3-plus");
    expect(generateSlug("80+ Gold")).toBe("80-plus-gold");
  });

  it("turns combining diacritic marks into separators", () => {
    expect(generateSlug("Café")).toBe("cafe");
    expect(generateSlug("résumé")).toBe("re-sume");
  });

  it("keeps the word processor when it is the whole name", () => {
    expect(generateSlug("Processor")).toBe("processor");
    expect(generateSlug("AMD Processor™")).toBe("amd");
  });

  it("returns an empty string for empty or symbol-only input", () => {
    expect(generateSlug("")).toBe("");
    expect(generateSlug("™®©")).toBe("");
  });

  it("truncates slugs to 255 characters", () => {
    expect(generateSlug("a".repeat(300))).toBe("a".repeat(255));
  });
});

describe("generateUniqueSlug", () => {
  it("returns the base slug immediately when it is free", async () => {
    const isTaken = async () => false;

    await expect(
      generateUniqueSlug(
        { name: "Intel Core i5-12400", code_name: "i5-12400", brand: "Intel" },
        isTaken
      )
    ).resolves.toBe("intel-core-i5-12400");
  });

  it("appends only new words from the code name when the base slug is taken", async () => {
    const taken = new Set(["intel-core-i5-3230m"]);

    await expect(
      generateUniqueSlug(
        { name: "Intel Core i5-3230M", code_name: "i5-3230M (BGA1023)", brand: "Intel" },
        async (slug) => taken.has(slug)
      )
    ).resolves.toBe("intel-core-i5-3230m-bga1023");
  });

  it("falls back to the brand when the code name adds no new words", async () => {
    const taken = new Set(["rtx-4070"]);

    await expect(
      generateUniqueSlug({ name: "RTX 4070", code_name: "RTX 4070", brand: "ASUS" }, async (slug) =>
        taken.has(slug)
      )
    ).resolves.toBe("rtx-4070-asus");
  });

  it("appends an incrementing number starting at 2 when candidates are taken", async () => {
    const takenWithBrand = new Set(["rtx-4070", "rtx-4070-msi", "rtx-4070-msi-2"]);
    await expect(
      generateUniqueSlug({ name: "RTX 4070", code_name: "RTX 4070", brand: "MSI" }, async (slug) =>
        takenWithBrand.has(slug)
      )
    ).resolves.toBe("rtx-4070-msi-3");

    const takenPlain = new Set(["rtx-4070", "rtx-4070-2"]);
    await expect(
      generateUniqueSlug({ name: "RTX 4070" }, async (slug) => takenPlain.has(slug))
    ).resolves.toBe("rtx-4070-3");
  });

  it("handles an empty name by using the suffix or a counter", async () => {
    await expect(
      generateUniqueSlug({ name: "", code_name: "AB12" }, async () => false)
    ).resolves.toBe("ab12");

    await expect(generateUniqueSlug({ name: "" }, async () => false)).resolves.toBe("2");
  });

  it("keeps the suffixed slug within 255 characters", async () => {
    const base = "x".repeat(255);
    const taken = new Set([base]);

    const result = await generateUniqueSlug(
      { name: "x".repeat(260), code_name: "v2" },
      async (slug) => taken.has(slug)
    );

    expect(result).toBe(`${"x".repeat(252)}-v2`);
    expect(result).toHaveLength(255);
  });
});
