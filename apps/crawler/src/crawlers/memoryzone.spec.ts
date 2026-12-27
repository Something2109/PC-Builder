import { Products } from "@pc-builder/shared";

import memoryzone from "./sellers/memoryzone";

const address = (product: Products) => String(memoryzone.path!(product, 1)!.request);

describe("MemoryZone crawler", () => {
  it("reads the coolers and the fans from their own pages", () => {
    expect([Products.COOLER, Products.AIO, Products.FAN].map(address)).toEqual([
      "https://memoryzone.com.vn/tan-nhiet-khi?page=1",
      "https://memoryzone.com.vn/tan-nhiet-nuoc?page=1",
      "https://memoryzone.com.vn/fan-case?page=1",
    ]);
  });

  it("has a different page for every product, so that none is dropped as a duplicate", () => {
    const products = Object.values(Products);
    const pages = products.filter((product) => memoryzone.path!(product, 1)).map(address);
    expect(pages).toHaveLength(11);
    expect(new Set(pages).size).toBe(pages.length);
  });
});
