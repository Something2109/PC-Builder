import { Products, ScraperType } from "@pc-builder/shared";

import { ScraperRegistry } from "./registry";

// Jest cannot load it, and nothing is parsed here.
jest.mock("jsdom", () => ({ JSDOM: class {} }));

describe("ScraperRegistry", () => {
  const list = ScraperRegistry.list();

  it("knows what to crawl on every website", () => {
    expect(list.filter(({ supportedProducts }) => !supportedProducts.length)).toEqual([]);
  });

  it("asks for another page of every shop", () => {
    for (const { config, type } of list) {
      if (type !== ScraperType.SELLERS) continue;
      const [first, second] = [1, 2].map((page) => config.path!(Products.CPU, page)!.request);
      expect(JSON.stringify(first)).not.toBe(JSON.stringify(second));
    }
  });

  it("offers only the products with a page", () => {
    for (const { config, supportedProducts } of list) {
      for (const product of supportedProducts) expect(config.path!(product, 1)).toBeTruthy();
    }
  });

  it("has the five shops, with the prices of the CPUs", () => {
    const shops = list.filter(({ type }) => type === ScraperType.SELLERS);
    expect(shops.map(({ name }) => name).sort()).toEqual([
      "anphat",
      "gearvn",
      "hacom",
      "kccshop",
      "memoryzone",
    ]);
    for (const { supportedProducts } of shops) expect(supportedProducts).toContain(Products.CPU);
  });
});
