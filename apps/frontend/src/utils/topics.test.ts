import { describe, expect, it } from "vitest";

import { isTopic, Topics } from "./topics";

describe("isTopic", () => {
  it.each(Topics)("accepts %s", (topic) => {
    expect(isTopic(topic)).toBe(true);
  });

  it.each(["", "GUIDE", "news", "guide/", "../guide"])("rejects %j", (value) => {
    expect(isTopic(value)).toBe(false);
  });
});
