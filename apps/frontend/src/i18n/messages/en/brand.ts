/** The pages of the brands and of their series, drawn on the server. */
export default {
  brands: "Brands",
  brandsText: "Choose a brand to see its parts and which ones the shops have.",
  backToBrands: "Back to the brands",
  noBrands: "There are no brands yet.",

  partCount: { one: "{count} part", other: "{count} parts" },
  kindCount: { one: "{count} kind", other: "{count} kinds" },
  inStockCount: "{count} in stock",
  noneInStock: "none in stock",

  brandTitle: "{brand} parts",
  brandMeta: "The PC parts of {brand} by kind, with the prices of the ones in stock.",
  noParts: "We have no parts of {brand} yet.",
  kinds: "By kind",
  seeInStock: "{count} in stock",
  inStock: "In stock now",
  inStockText: "The cheapest parts first, at the shops we follow.",
  nothingInStock: "No shop we follow has a price for these parts now.",
  pricesFailed: "Could not load the prices.",
  series: "Series",
  seriesText: "The ones in stock first, then the largest.",
  allSeries: "Show {count} more",

  seriesTitle: "{brand} {series}",
  seriesMeta:
    "Compare the {count} parts of the {series} series of {brand}: specifications and prices.",
  backToBrand: "Back to {brand}",
  all: "All",
  onlyInStock: "In stock",
  kindsLabel: "Kinds of parts",
  stockLabel: "Parts to show",
  filterSeries: "Filter these parts",
  items: "items",
  noneOfKind: "None of these parts is in stock now.",
} as const;
