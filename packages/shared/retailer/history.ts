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
 * @param read When each shop was last read.
 */
export function cheapestByDay(changes: PriceChange[], read: Date[]): PriceHistory {
  const current = new Map<string, number>();
  const days = new Map<string, number | null>();

  for (const { link, price, availability, recordedAt } of changes) {
    if (availability && price > 0) current.set(link, price);
    else current.delete(link);
    days.set(dayFormat.format(recordedAt), current.size ? Math.min(...current.values()) : null);
  }

  const points: PricePoint[] = [];
  for (const [date, price] of days) {
    const last = points.at(-1);
    if (last ? last.price !== price : price !== null) points.push({ date, price });
  }

  const until = [...days.keys(), ...read.map((date) => dayFormat.format(date))].sort().at(-1);
  return { points, until: until ?? null };
}
