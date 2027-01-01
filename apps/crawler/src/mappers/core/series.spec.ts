import { productLine } from "./series";

describe("productLine", () => {
  const rules = [
    [/\bALPHA\b/i, "Alpha"],
    [/\bBETA\b/i, "Beta"],
    [/^([A-Z]+)-(\d)/i, (match: RegExpMatchArray) => match[1].toUpperCase()],
  ] as const;

  it("returns the first matching rule", () => {
    expect(productLine("BETA ALPHA 100", rules)).toBe("Alpha");
  });

  it("passes the regex match to a function value", () => {
    expect(productLine("cr-1000", rules)).toBe("CR");
  });

  it("returns undefined when nothing matches", () => {
    expect(productLine("12020", rules)).toBeUndefined();
    expect(productLine("", rules)).toBeUndefined();
  });
});
