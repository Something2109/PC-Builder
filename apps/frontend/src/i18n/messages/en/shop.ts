/** The pages of the shops, drawn on the server. */
export default {
  shops: "Shops",
  shopsText: "The shops we follow, with the parts we found in stock.",
  backToShops: "Back to the shops",

  partCount: { one: "{count} part in stock", other: "{count} parts in stock" },
  readOn: "Newest price of {date}",
  noPrices: "We have no recent price of this shop.",

  shopTitle: "PC parts at {shop}",
  shopMeta: "PC parts in stock at {shop}, with their prices and where they are the cheapest.",
  visit: "Visit {site}",
  honest:
    "{shop} sells more than this list: it only has the products we could match with certainty. Check the price at the shop before you buy.",
  empty:
    "We have no recent price of {shop}, so this list is empty. The shop may well have the part you want.",

  kindsLabel: "Kinds of parts",
  all: "All",
  items: "parts",
  priceOf: "price of {date}",
  cheapestOf: "Cheapest of {count} shops",
  soldBy: "In stock at {count} shops",
} as const;
