import { RetailOffer } from "@pc-builder/shared/retailer/Product";
import { describe, expect, it } from "vitest";

import { bestOffer, formatPrice, sumOffers } from "./price";

const offer = (price: number, availability = true) => ({ price, availability }) as RetailOffer;

describe("prices", () => {
  it("writes the price in dong", () => {
    expect(formatPrice(3290000)).toBe("3.290.000 ₫");
  });

  it("never proposes an offer out of stock", () => {
    expect(bestOffer([offer(5), offer(7), offer(1, false)])?.price).toBe(5);
    expect(bestOffer([offer(1, false)])).toBeUndefined();
    expect(bestOffer(undefined)).toBeUndefined();
  });

  it("counts a part chosen twice twice, and tells the parts without a price", () => {
    const offers = { ram: [offer(10)], cpu: [offer(3, false)] };

    expect(sumOffers(["ram", "ram", "cpu", "case"], offers)).toEqual({ total: 20, missing: 2 });
    expect(sumOffers([], offers)).toEqual({ total: 0, missing: 0 });
  });
});
