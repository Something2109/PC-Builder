import { describe, expect, it } from "vitest";

import { describeHistory, plotHistory } from "./history";

const history = (...prices: (number | null)[]) => ({
  points: prices.map((price, index) => ({ date: `2024-0${index + 1}-01`, price })),
  until: "2024-09-01",
});

describe("describeHistory", () => {
  it("says nothing before a second price", () => {
    expect(describeHistory(history())).toBeUndefined();
    expect(describeHistory(history(100))).toBeUndefined();
    expect(describeHistory(history(100, null))).toBeUndefined();
  });

  it("compares the last price with the one before, over a gap", () => {
    expect(describeHistory(history(80, 100, null, 75))).toMatchObject({
      change: -0.25,
      previous: { price: 100 },
      lowest: { price: 75 },
    });
  });

  it("has no change while the part is out of stock", () => {
    expect(describeHistory(history(100, 80, null))).toMatchObject({
      change: undefined,
      lowest: { price: 80 },
    });
  });
});

describe("plotHistory", () => {
  it("draws steps up to the last day a shop was read", () => {
    const { path, low, high } = plotHistory({
      points: [
        { date: "2024-01-01", price: 200 },
        { date: "2024-01-02", price: 100 },
      ],
      until: "2024-01-05",
    });
    expect([low, high]).toEqual([100, 200]);
    expect(path).toBe("M0 0H0.25V1H1");
  });

  it("leaves a gap while no shop has the part", () => {
    const { path } = plotHistory({
      points: [
        { date: "2024-01-01", price: 200 },
        { date: "2024-01-02", price: null },
        { date: "2024-01-03", price: 100 },
      ],
      until: "2024-01-05",
    });
    expect(path).toBe("M0 0H0.25M0.5 1H1");
  });
});
