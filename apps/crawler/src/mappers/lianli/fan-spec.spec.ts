import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { fanSpec } from "./fan-spec";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Lian Li fanSpec", () => {
  it("returns undefined when neither speed nor dimensions are present", () => {
    const { context, issues } = makeContext();
    expect(fanSpec(new RecordReader({ "FAN SPEED": "–" }), context)).toBeUndefined();
    expect(issues).toEqual([]);
  });

  it("maps fan specifications and derives form factor from width for elongated frames", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "FAN DIMENSIONS": "124 x 120 x 25 mm",
      "FAN SPEED": "200 ~ 2100 RPM",
      "MAX. AIRFLOW": "69.17 CFM",
      "MAX. AIR PRESSURE": "2.66 mmH2O",
      "ACOUSTIC NOISE": "29 dB(A)",
      "BEARING TYPE": "FDB",
      "CONNECTOR TYPE": "4-Pin PWM",
      "RATED VOLTAGE": "DC 12V",
    });

    expect(fanSpec(record, context)).toEqual({
      form_factor: "120",
      length: 124,
      width: 120,
      height: 25,
      voltage: 12,
      speed: 2100,
      airflow: 69.17,
      static_pressure: 2.66,
      noise: 29,
      bearing: "Fluid dynamic",
      connector: "4 pin",
    });
    expect(issues).toEqual([]);
  });

  it("reports unknown bearing types", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "FAN SPEED": "1800 RPM",
      "BEARING TYPE": "Magnetic",
    });

    expect(fanSpec(record, context)).toMatchObject({ speed: 1800, bearing: undefined });
    expect(issues).toEqual([
      { field: "fan_spec.bearing", reason: "no matching value", value: "Magnetic" },
    ]);
  });
});
