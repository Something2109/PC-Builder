import { MapContext } from "../core/types";
import { coolerFans, fanConnector, fanSize, fanSpec, frame, lights } from "./fan-spec";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Jonsbo fan spec helpers", () => {
  it("matches valid fan form factor sizes", () => {
    expect(fanSize(120)).toBe("120");
    expect(fanSize(140)).toBe("140");
    expect(fanSize(123)).toBeUndefined();
  });

  describe("frame", () => {
    it("returns empty for missing size and dimensions for a square fan", () => {
      const { context, issues } = makeContext();
      expect(frame(undefined, context)).toEqual({});
      expect(frame("120mm*120mm*25mm", context)).toEqual({
        form_factor: "120",
        length: 120,
        width: 120,
        height: 25,
      });
      expect(issues).toEqual([]);
    });

    it("detects joined fan frames and reports unknown rectangular dimensions", () => {
      const { context, issues } = makeContext();
      expect(frame("362mm*123mm*28mm", context)).toEqual({
        form_factor: "120",
        height: 28,
        count: 3,
      });
      expect(frame("100mm*50mm*25mm", context)).toEqual({});
      expect(issues).toEqual([
        { field: "fan_spec", reason: "size of the joined fans", value: "362mm*123mm*28mm" },
        { field: "fan_spec", reason: "unknown size of the fan", value: "100mm*50mm*25mm" },
      ]);
    });
  });

  describe("fanConnector", () => {
    it("ignores RGB and USB connectors when reading the fan power plug", () => {
      const { context, issues } = makeContext();
      expect(fanConnector("FAN 4PIN PWM / LED 3PIN ARGB", context)).toBe("4 pin");
      expect(fanConnector("FAN 1*4P LED 1*3P", context)).toBe("4 pin");
      expect(fanConnector("FAN/LED 3PIN", context)).toBe("3 pin");
      expect(fanConnector("USB 9PIN", context)).toBeUndefined();
      expect(issues).toEqual([]);
    });

    it("reports ambiguous connectors and Molex D-type plugs", () => {
      const { context, issues } = makeContext();
      expect(fanConnector("1*3Pin+1*4Pin", context)).toBeUndefined();
      expect(fanConnector("D型口", context)).toBeUndefined();
      expect(issues).toEqual([
        { field: "fan_spec.connector", reason: "several connectors", value: "1*3Pin+1*4Pin" },
        { field: "fan_spec.connector", reason: "several connectors", value: "D型口" },
      ]);
    });
  });

  it("detects addressable RGB lighting from ARGB or LED 5V", () => {
    expect(lights("Model ARGB")).toBe("3 pin 5V Addressable RGB");
    expect(lights("Model", "4PIN", "FAN DC12V LED DC 5V")).toBe("3 pin 5V Addressable RGB");
    expect(lights("Model", "4PIN", "DC 12V")).toBeUndefined();
  });

  describe("fanSpec", () => {
    it("maps fan specifications and reports unknown bearing types", () => {
      const { context, issues } = makeContext();
      expect(
        fanSpec(
          {
            name: "SL-120 ARGB",
            size: "120mm*120mm*25mm",
            speed: "600-1800RPM(±10%)",
            airflow: "25.5-62.8CFM",
            noise: "18.1-29.5dB(A)",
            pressure: "0.4-2.1mmH2O",
            bearing: "Mystery Maglev",
            connector: "4PIN PWM",
            voltage: "FAN DC12V LED 5V",
          },
          context
        )
      ).toEqual({
        form_factor: "120",
        length: 120,
        width: 120,
        height: 25,
        voltage: 12,
        speed: 1800,
        airflow: 62.8,
        noise: 29.5,
        static_pressure: 2.1,
        bearing: undefined,
        connector: "4 pin",
        rgb: "3 pin 5V Addressable RGB",
      });
      expect(issues).toEqual([
        { field: "fan_spec.bearing", reason: "no matching value", value: "Mystery Maglev" },
      ]);
    });
  });

  describe("coolerFans", () => {
    it("delegates directly when only one fan is described", () => {
      const { context, issues } = makeContext();
      expect(
        coolerFans({ size: "120mm*120mm*25mm", speed: "1500RPM", connector: "4PIN" }, context)
      ).toEqual({
        form_factor: "120",
        length: 120,
        width: 120,
        height: 25,
        voltage: undefined,
        speed: 1500,
        airflow: undefined,
        noise: undefined,
        static_pressure: undefined,
        bearing: undefined,
        connector: "4 pin",
        rgb: undefined,
      });
      expect(issues).toEqual([]);
    });

    it("keeps shared attributes of two different fans and reports differences", () => {
      const { context, issues } = makeContext();
      expect(
        coolerFans(
          {
            size: "120mm*120mm*25mm (Fan 1)\n120mm*120mm*25mm (Fan 2)",
            speed: "1800RPM (Fan 1)\n1500RPM (Fan 2)",
            connector: "4PIN PWM / LED 3PIN ARGB (Fan 1)\n4PIN PWM (Fan 2)",
          },
          context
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
        connector: "4 pin",
        count: 2,
        rgb: "3 pin 5V Addressable RGB",
      });
      expect(issues).toEqual([
        { field: "fan_spec", reason: "two different fans", value: "speed: 1800 / 1500" },
      ]);
    });
  });
});
