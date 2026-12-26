import { RetailOffer, RetailOffers } from "@pc-builder/shared/retailer/Product";

const priceFormat = new Intl.NumberFormat("vi-VN");

export const formatPrice = (price: number) => `${priceFormat.format(price)} ₫`;

/** The cheapest offer in stock. The server sends the offers in this order. */
export const bestOffer = (offers: RetailOffer[] = []): RetailOffer | undefined =>
  offers.find(({ availability }) => availability);

/** @param ids The parts of the build, repeated for the ones chosen several times. */
export function sumOffers(ids: string[], offers: RetailOffers) {
  const prices = ids.map((id) => bestOffer(offers[id])?.price);
  return {
    total: prices.reduce<number>((sum, price) => sum + (price ?? 0), 0),
    /** How many parts the total leaves out. */
    missing: prices.filter((price) => price === undefined).length,
  };
}
