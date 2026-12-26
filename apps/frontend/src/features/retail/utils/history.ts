import { PriceHistory, PricePoint } from "@pc-builder/shared/retailer/history";

type Known = { date: string; price: number };

const isKnown = (point: PricePoint): point is Known => point.price !== null;

/** What to say about the prices, or nothing while there is only one. */
export function describeHistory({ points }: PriceHistory) {
  const known = points.filter(isKnown);
  const last = points.at(-1);
  if (known.length < 2 || !last) return undefined;

  const lowest = known.reduce((best, point) => (point.price <= best.price ? point : best));
  const previous = known.at(-2)!;
  const change = isKnown(last) ? (last.price - previous.price) / previous.price : undefined;

  return { lowest, previous, last, change };
}

/** The place of a day in the chart, from 0 to 1. */
const time = (date: string) => Date.parse(date);

/** The points of the chart: both axes from 0 to 1, the highest price at 0. */
export function plotHistory({ points, until }: PriceHistory) {
  const prices = points.filter(isKnown).map(({ price }) => price);
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const start = time(points[0].date);
  const end = Math.max(time(until ?? points[0].date), time(points.at(-1)!.date));

  const x = (date: string) => (end > start ? (time(date) - start) / (end - start) : 0);
  const y = (price: number) => (high > low ? (high - price) / (high - low) : 0.5);

  const marks = points.map((point) => ({
    ...point,
    x: x(point.date),
    y: point.price === null ? undefined : y(point.price),
  }));

  // A price lasts until the next one: steps, not slopes.
  let path = "";
  marks.forEach((mark, index) => {
    if (mark.y === undefined) return;
    const before = marks[index - 1]?.y;
    path += before === undefined ? `M${mark.x} ${mark.y}` : `V${mark.y}`;
    path += `H${marks[index + 1]?.x ?? 1}`;
  });

  return { low, high, marks, path };
}
