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

  // The shops of a part
  prices: "Prices",
  pricesFailed: "Could not load the prices.",
  pricesLoading: "Loading the prices...",
  noShop: "No shop has a price for this part yet.",
  priceOf: "Price of {date}",
  moreAtShop: "All parts at {shop}",
  inStock: "In stock",
  outOfStock: "Out of stock",

  // The price history
  history: "Price history",
  historyText: "The cheapest shop in stock on each day.",
  down: "Down",
  up: "Up",
  change: "{change} from {price}.",
  lowest: "Lowest: {price} on {date}.",
  showTable: "Show as a table",
  from: "From",
  fromDate: "From {date}",
} as const;
