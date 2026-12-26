import { describe, expect, it } from "vitest";

import { formatLaunchDate } from "./date";

describe("formatLaunchDate", () => {
  it("gives the same day for midnight in Vietnam and in UTC", () => {
    expect(formatLaunchDate("2020-11-04T17:00:00.000Z")).toBe("2020-11-05");
    expect(formatLaunchDate("2020-11-05T00:00:00.000Z")).toBe("2020-11-05");
    expect(formatLaunchDate("2020-11-04T17:00:00.000Z", "vi")).toBe("05/11/2020");
  });
});
