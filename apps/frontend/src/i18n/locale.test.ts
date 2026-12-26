import { describe, expect, it } from "vitest";

import { detectLocale } from "./locale";

describe("detectLocale", () => {
  it("keeps the chosen language, whatever the browser asks", () => {
    expect(detectLocale("en", "vi-VN,vi;q=0.9")).toBe("en");
    expect(detectLocale("vi", "en-US,en;q=0.9")).toBe("vi");
  });

  it("does not trust an unknown cookie", () => {
    expect(detectLocale("fr", "en-US")).toBe("en");
    expect(detectLocale("__proto__", "vi")).toBe("vi");
    expect(detectLocale("", undefined)).toBe("vi");
  });

  it.each([
    ["vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7", "vi"],
    ["VI", "vi"],
    ["en-US,en;q=0.9,vi;q=0.8", "en"],
    // The order does not count, the quality does.
    ["en;q=0.5, vi;q=0.9", "vi"],
    ["vi;q=0, en;q=0.1", "en"],
    // Neither of ours first: the best one of ours.
    ["fr-FR,vi;q=0.9,en;q=0.8", "vi"],
    ["fr-FR,fr;q=0.9", "en"],
  ])("reads the header %s as %s", (header, locale) => {
    expect(detectLocale(undefined, header)).toBe(locale);
  });

  it.each([undefined, null, "", "*", " , ;q=1"])(
    "is Vietnamese without a preference: %s",
    (header) => {
      expect(detectLocale(undefined, header)).toBe("vi");
    }
  );
});
