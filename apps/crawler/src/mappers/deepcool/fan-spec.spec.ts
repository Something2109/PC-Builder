import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { fanSpec, highest, light, pins } from "./fan-spec";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("DeepCool fan spec helpers", () => {
  it("reads the highest value ignoring tolerances, mmH2O and second lines", () => {
    expect(highest("500~1850 RPM±10%")).toBe(1850);
    expect(highest("900±150-1800±10%RPM")).toBe(1800);
    expect(highest("≤28 dB(A)\n15% duty cycle")).toBe(28);
    expect(highest("2.4 mmH2O")).toBe(2.4);
    expect(highest(undefined)).toBeUndefined();
  });

  it("matches fan connector pin counts", () => {
    expect(pins("4-pin PWM")).toBe("4 pin");
    expect(pins("3 pin")).toBe("3 pin");
    expect(pins("SATA")).toBeUndefined();
  });

  it("detects RGB lighting from LED Connector and LED Type", () => {
    const addr = new RecordReader({
      "LED Connector": "3-pin(+5V-D-G)",
      "LED Rated Voltage": "5 VDC",
    });
    expect(light(addr)).toBe("3 pin 5V Addressable RGB");
    expect(addr.unread()).toEqual([]);

    const rgb = new RecordReader({ "LED Connector": "4-pin(+12V-G-R-B)" });
    expect(light(rgb)).toBe("4 pin 12V RGB");

    const byType = new RecordReader({ "LED Type": "Addressable RGB LED" });
    expect(light(byType)).toBe("3 pin 5V Addressable RGB");

    expect(light(new RecordReader({}))).toBeUndefined();
  });

  it("maps a complete fan record and ignores non-column attributes", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "Fan Dimensions": "120×120×25 mm(L×W×H)",
      "Fan Speed": "500~1850 RPM±10%",
      "Fan Airflow": "68.99 CFM",
      "Fan Air Pressure": "2.19 mmAq",
      "Fan Noise": "≤28 dB(A)",
      "Bearing Type": "Hydro Bearing",
      "Fan Connector": "4-pin PWM",
      "Fan Rated Voltage": "12 VDC",
      "Fan Rated Current": "0.12 A",
      "Fan Power Consumption": "1.44 W",
      "Noise level on the side": "26 dB(A)",
    });

    expect(fanSpec(record, context)).toEqual({
      form_factor: "120",
      length: 120,
      width: 120,
      height: 25,
      voltage: 12,
      speed: 1850,
      airflow: 68.99,
      static_pressure: 2.19,
      noise: 28,
      bearing: "Hydraulic",
      connector: "4 pin",
    });
    expect(issues).toEqual([]);
    expect(record.unread()).toEqual([]);
  });

  it("keeps the first fan when two fans are listed and reports unknown bearings", () => {
    const { context, issues } = makeContext();
    const record = new RecordReader({
      "Fan Dimensions": "140×140×25 mm / 120×120×25 mm",
      "Fan Speed": "1500 RPM / 1300 RPM",
      "Bearing Type": "Magnetic Levitation",
    });

    expect(fanSpec(record, context)).toEqual({
      form_factor: "140",
      length: 140,
      width: 140,
      height: 25,
      voltage: undefined,
      speed: 1500,
      airflow: undefined,
      static_pressure: undefined,
      noise: undefined,
      bearing: undefined,
      connector: undefined,
    });
    expect(issues).toEqual([
      {
        field: "fan_spec",
        reason: "two fans, the first one is kept",
        value: "140×140×25 mm / 120×120×25 mm; 1500 RPM / 1300 RPM",
      },
      { field: "fan_spec.bearing", reason: "no matching value", value: "Magnetic Levitation" },
    ]);
  });
});
