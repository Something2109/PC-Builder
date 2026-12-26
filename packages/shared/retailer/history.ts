import { PRICE_DAYS } from "./Product";

/** What a product of a shop cost from a moment on. */
export type PriceChange = { link: string; price: number; availability: boolean; recordedAt: Date };

/** The cheapest price in stock from a day on. Null when no shop had the part. */
export type PricePoint = { date: string; price: number | null };

export type PriceHistory = {
  /** One for each day the cheapest price changed, the oldest first. */
  points: PricePoint[];
  /** The last day a shop was read: nothing is known after it. */
  until: string | null;
};

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Follow the cheapest price of a part over its shops, at the end of each day:
 * the shops are read one after the other, which must not look like changes.
 *
 * @param changes The changes of every shop, the oldest first.
 * @param products When each product was last read. Its price ends some days later, if other
 * products were still read by then.
 */
export function cheapestByDay(
  changes: PriceChange[],
  products: { link: string; readAt: Date }[]
): PriceHistory {
  const lastRead = Math.max(...products.map(({ readAt }) => readAt.getTime()));
  const ends = products
    .map(({ link, readAt }) => ({
      ...{ link, price: 0, availability: false },
      recordedAt: new Date(readAt.getTime() + PRICE_DAYS * 24 * 60 * 60 * 1000),
    }))
    .filter(({ recordedAt }) => recordedAt.getTime() <= lastRead);
  const events = [...changes, ...ends].sort(
    (a, b) => a.recordedAt.getTime() - b.recordedAt.getTime()
  );

  const current = new Map<string, number>();
  const days = new Map<string, number | null>();

  for (const { link, price, availability, recordedAt } of events) {
    if (availability && price > 0) current.set(link, price);
    else current.delete(link);
    days.set(dayFormat.format(recordedAt), current.size ? Math.min(...current.values()) : null);
  }

  const points: PricePoint[] = [];
  for (const [date, price] of days) {
    const last = points.at(-1);
    if (last ? last.price !== price : price !== null) points.push({ date, price });
  }

  const until = [...days.keys(), ...products.map(({ readAt }) => dayFormat.format(readAt))]
    .sort()
    .at(-1);
  return { points, until: until ?? null };
}
