import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { coolerFans, fanSpec } from "./fan-spec";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Thermalright fan spec helpers", () => {
  it("maps a single fan and ignores electrical noise attributes", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "Fan Dimension": "L120 mm x W120 mm x H25 mm",
      "Rated Voltage": "12V",
      "Rated Speed": "1550 RPM±10% (MAX)",
      "Air Flow": "66.17 CFM (MAX)",
      "Noise Level": "25.6 dBA",
      "Air Pressure": "1.53 mm H2O",
      "Bearing Type": "S-FDB Bearing",
      Connector: "4 PIN (PWM Fan connector)",
      "ARGB Connector": "3 PIN 5V",
      "Rated Current": "0.2A",
    });

    expect(fanSpec(record, "", context)).toEqual({
      form_factor: "120",
      length: 120,
      width: 120,
      height: 25,
      voltage: 12,
      speed: 1550,
      airflow: 66.17,
      noise: 25.6,
      static_pressure: 1.53,
      bearing: "Fluid dynamic",
      connector: "4 pin",
      rgb: "3 pin 5V Addressable RGB",
    });
    expect(issues).toEqual([]);
    expect(record.unread()).toEqual([]);
  });

  it("detects joined fan frames and reports unknown bearings", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      Dimension: "L360 mm x W120 mm x H25 mm",
      Bearing: "Custom Bearing",
    });

    expect(fanSpec(record, "", context, "Dimension")).toEqual({
      form_factor: "120",
      height: 25,
      count: 3,
      voltage: undefined,
      speed: undefined,
      airflow: undefined,
      noise: undefined,
      static_pressure: undefined,
      bearing: undefined,
      connector: undefined,
      rgb: undefined,
    });
    expect(issues).toEqual([
      { field: "fan_spec.bearing", reason: "no matching value", value: "Custom Bearing" },
      { field: "fan_spec", reason: "size of the joined fans", value: "L360 mm x W120 mm x H25 mm" },
    ]);
  });

  it("handles zero, one and two different cooler fans", () => {
    const none = makeContext();
    expect(coolerFans(new RecordReader({}), none.context)).toEqual({});

    const one = makeContext();
    expect(
      coolerFans(
        new RecordReader({
          Fan: "TL-C12",
          "Fan - Dimension": "L120 mm x W120 mm x H25 mm",
          "Fan - Rated Speed": "1500 RPM",
        }),
        one.context
      )
    ).toMatchObject({ form_factor: "120", speed: 1500 });
    expect(one.issues).toEqual([]);

    const two = makeContext();
    expect(
      coolerFans(
        new RecordReader({
          Fan: "TL-C12",
          "Fan - Dimension": "L120 mm x W120 mm x H25 mm",
          "Fan - Rated Speed": "1850 RPM",
          "Fan 2": "TL-B12",
          "Fan 2 - Dimension": "L120 mm x W120 mm x H25 mm",
          "Fan 2 - Rated Speed": "1500 RPM",
        }),
        two.context
      )
    ).toEqual({
      form_factor: "120",
      length: 120,
      width: 120,
      height: 25,
      voltage: undefined,
      airflow: undefined,
      noise: undefined,
      static_pressure: undefined,
      bearing: undefined,
      connector: undefined,
      rgb: undefined,
      count: 2,
    });
    expect(two.issues).toEqual([
      { field: "fan_spec", reason: "two different fans", value: "speed: 1850 / 1500" },
    ]);
  });
});
