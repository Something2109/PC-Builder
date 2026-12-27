import { describe, expect, it } from "vitest";

import { formatLaunchDate, formatWrittenDate } from "./date";

describe("formatLaunchDate", () => {
  it("gives the same day for midnight in Vietnam and in UTC", () => {
    expect(formatLaunchDate("2020-11-04T17:00:00.000Z")).toBe("2020-11-05");
    expect(formatLaunchDate("2020-11-05T00:00:00.000Z")).toBe("2020-11-05");
    expect(formatLaunchDate("2020-11-04T17:00:00.000Z", "vi")).toBe("05/11/2020");
  });
});

describe("formatWrittenDate", () => {
  // Already the next day in Vietnam.
  const evening = "2026-12-27T18:32:20Z";

  it("gives the day it is in Vietnam, with the name of the month", () => {
    expect(formatWrittenDate(evening, "en", "long")).toBe("December 28, 2026");
    expect(formatWrittenDate(new Date(evening), "en", "short")).toBe("Dec 28, 2026");
  });

  it("follows the language", () => {
    expect(formatWrittenDate(evening, "vi", "long")).toMatch(/^28 tháng 12,? 2026$/);
  });
});
