export default {
  price: "Price",
  unknownPrice: "Unknown price",
  loading: "Loading...",
  noPrice: "No price",

  // The total of a build
  total: "Estimated total",
  totalFailed: "Could not load the prices",
  totalMissing: {
    one: "Without {count} part no shop has in stock with a price.",
    other: "Without {count} parts no shop has in stock with a price.",
  },
  totalText: "The cheapest shop in stock for each part, without delivery.",
  budget: "Budget (₫)",
  budgetPlaceholder: "For example 20000000",
  overBudget: "{price} over the budget",
  budgetLeft: "{price} left",
} as const;
