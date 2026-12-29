import { safeStringify } from "./safe-json";

describe("safeStringify", () => {
  it("serializes primitives, plain objects, arrays and undefined", () => {
    expect(safeStringify({ a: 1, b: [true, "x"] })).toBe('{"a":1,"b":[true,"x"]}');
    expect(safeStringify(null)).toBe("null");
    expect(safeStringify(undefined)).toBe("undefined");
  });

  it("serializes bigints as strings", () => {
    expect(safeStringify({ id: BigInt("12345678901234567890") })).toBe(
      '{"id":"12345678901234567890"}'
    );
  });

  it("preserves Error name, message and stack", () => {
    const error = new Error("boom");
    expect(JSON.parse(safeStringify(error))).toEqual({
      name: "Error",
      message: "boom",
      stack: error.stack,
    });
  });

  it("replaces circular references and repeated shared references with [Circular]", () => {
    const circular: Record<string, unknown> = { name: "root" };
    circular.self = circular;
    expect(JSON.parse(safeStringify(circular))).toEqual({
      name: "root",
      self: "[Circular]",
    });

    const shared = { a: 1 };
    expect(JSON.parse(safeStringify({ first: shared, second: shared }))).toEqual({
      first: { a: 1 },
      second: "[Circular]",
    });
  });

  it("returns an [Unserializable: ...] marker when toJSON throws", () => {
    const badError = {
      toJSON() {
        throw new Error("bad json");
      },
    };
    const badString = {
      toJSON() {
        throw "raw throw";
      },
    };

    expect(safeStringify(badError)).toBe("[Unserializable: bad json]");
    expect(safeStringify(badString)).toBe("[Unserializable: raw throw]");
  });
});
