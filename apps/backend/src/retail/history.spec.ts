import { cheapestByDay, PriceChange } from "@pc-builder/shared/retailer/history";

const change = (day: string, link: string, price: number, availability = true): PriceChange => ({
  ...{ link, price, availability },
  recordedAt: new Date(day.includes("T") ? day : `${day}T05:00:00Z`),
});

describe("cheapestByDay", () => {
  it("keeps the price of the shops which did not change", () => {
    const { points } = cheapestByDay(
      [
        change("2024-09-01", "a", 500),
        change("2024-09-01", "b", 400),
        change("2024-10-01", "b", 600),
        change("2024-11-01", "a", 300),
      ],
      []
    );
    expect(points).toEqual([
      { date: "2024-09-01", price: 400 },
      { date: "2024-10-01", price: 500 },
      { date: "2024-11-01", price: 300 },
    ]);
  });

  it("has one price a day, and none when nothing changed", () => {
    const { points } = cheapestByDay(
      [
        change("2024-09-01T03:00:00Z", "a", 500),
        change("2024-09-01T04:00:00Z", "b", 400),
        // A dearer shop, which does not matter.
        change("2024-10-01", "c", 900),
      ],
      []
    );
    expect(points).toEqual([{ date: "2024-09-01", price: 400 }]);
  });

  it("has a gap while no shop has the part, and does not start with one", () => {
    const { points } = cheapestByDay(
      [
        change("2024-08-01", "a", 0),
        change("2024-09-01", "a", 500),
        change("2024-10-01", "a", 500, false),
        change("2024-11-01", "a", 450),
      ],
      []
    );
    expect(points).toEqual([
      { date: "2024-09-01", price: 500 },
      { date: "2024-10-01", price: null },
      { date: "2024-11-01", price: 450 },
    ]);
  });

  it("uses the days of Vietnam, and tells the last one a shop was read", () => {
    expect(
      cheapestByDay(
        [change("2024-09-01T18:00:00Z", "a", 5)],
        [{ link: "a", readAt: new Date("2024-12-18T00:00:00Z") }]
      )
    ).toEqual({ points: [{ date: "2024-09-02", price: 5 }], until: "2024-12-18" });
    expect(cheapestByDay([], [])).toEqual({ points: [], until: null });
  });

  it("ends the price of a product which is not read any more", () => {
    const read = (link: string, day: string) => ({ link, readAt: new Date(`${day}T05:00:00Z`) });
    const changes = [change("2024-12-01", "gone", 300), change("2024-12-01", "kept", 500)];

    expect(
      cheapestByDay(changes, [read("gone", "2024-12-18"), read("kept", "2026-12-26")])
    ).toEqual({
      points: [
        { date: "2024-12-01", price: 300 },
        { date: "2025-01-01", price: 500 },
      ],
      until: "2026-12-26",
    });
    // An older crawl was added later: its last price is the last reading, not the one of the product
    const added = [...changes, change("2025-05-01", "gone", 200)];
    expect(
      cheapestByDay(added, [read("gone", "2024-12-18"), read("kept", "2026-12-26")]).points
    ).toEqual([
      { date: "2024-12-01", price: 300 },
      { date: "2025-05-01", price: 200 },
      { date: "2025-05-15", price: 500 },
    ]);
    // Nobody read the shops since: it is only the end of what is known.
    expect(cheapestByDay(changes, [read("gone", "2024-12-18")])).toEqual({
      points: [{ date: "2024-12-01", price: 300 }],
      until: "2024-12-18",
    });
  });
});
