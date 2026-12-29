import { MapContext } from "../core/types";
import { collect, isFootnote, joinLines, splitItems, tidy, toItem } from "./mainboard-items";

const makeContext = () => {
  const issues: { field: string; reason: string; value?: unknown }[] = [];
  const context: MapContext = {
    issue: (field, reason, value) => issues.push({ field, reason, value }),
  };
  return { context, issues };
};

describe("Gigabyte mainboard item helpers", () => {
  describe("tidy", () => {
    it("removes marks, control characters and footnotes, and normalizes punctuation", () => {
      expect(tidy("• Intel®\u00ad Core™{{Footnote.1}} １２３，456、789 ╳ 2\u0085")).toBe(
        "Intel Core 123, 456, 789 x 2"
      );
      expect(tidy("  -·‧  spacing   here  ")).toBe("spacing here");
    });
  });

  describe("isFootnote", () => {
    it("detects asterisk, fullwidth asterisk, dot, note and parenthetical footnotes", () => {
      expect(isFootnote("* Support depends on CPU")).toBe(true);
      expect(isFootnote("＊ Fullwidth note")).toBe(true);
      expect(isFootnote(". leading dot")).toBe(true);
      expect(isFootnote("Note: optional feature")).toBe(true);
      expect(isFootnote("(Please refer to manual)")).toBe(true);
    });

    it("does not treat slot notes or normal items as footnotes", () => {
      expect(isFootnote("(slot 1) PCIe x16")).toBe(false);
      expect(isFootnote("2 x HDMI ports")).toBe(false);
    });
  });

  describe("toItem", () => {
    it("extracts leading counts in common formats", () => {
      expect(toItem("2 x HDMI ports")).toEqual({ count: 2, text: "HDMI ports" });
      expect(toItem("2 x x USB 2.0")).toEqual({ count: 2, text: "USB 2.0" });
      expect(toItem("6 * Audio jacks")).toEqual({ count: 6, text: "Audio jacks" });
      expect(toItem("4 SATA connectors")).toEqual({ count: 4, text: "SATA connectors" });
      expect(toItem("2xUSB 2.0")).toEqual({ count: 2, text: "USB 2.0" });
    });

    it("leaves count undefined when none is given", () => {
      expect(toItem("HDMI port")).toEqual({ text: "HDMI port" });
    });
  });

  describe("joinLines", () => {
    it("rejoins wrapped sentences, open parentheses, trailing commas and hyphenated sup-", () => {
      expect(
        joinLines([
          "1 x 3-port hub sup-",
          "porting USB 3.0",
          "3 x audio jacks (Line In,",
          "Line Out, Mic In)",
          "1 x HDMI port,",
          "supporting 4K",
          "2 x",
          "",
          "2 x DisplayPort",
        ])
      ).toEqual([
        "1 x 3-port hub supporting USB 3.0",
        "3 x audio jacks (Line In, Line Out, Mic In)",
        "1 x HDMI port, supporting 4K",
        "2 x DisplayPort",
      ]);
    });

    it("keeps counted items and footnotes separate while joining plain continuation lines", () => {
      expect(
        joinLines([
          "2 x USB 2.0/1.1 connectors",
          "4 ports by cable",
          "* footnote line",
          "audio jacks (Line In, Line Out)",
        ])
      ).toEqual([
        "2 x USB 2.0/1.1 connectors",
        "4 ports by cable",
        "* footnote line",
        "audio jacks (Line In, Line Out)",
      ]);
    });
  });

  describe("splitItems", () => {
    it("splits multi-item lines outside parentheses and ignores footnotes", () => {
      expect(
        splitItems([
          "1 x LPT, 2 x COM ports",
          "3 x audio jacks (1 x Line In, 1 x Line Out, 1 x Mic In)",
          "1 x PS/2 keyboard, 1 x PS/2 mouse",
          "2 x USB 2.0, 2 USB 3.0",
          "* Ignored footnote",
        ])
      ).toEqual([
        { count: 1, text: "LPT" },
        { count: 2, text: "COM ports" },
        { count: 3, text: "audio jacks (1 x Line In, 1 x Line Out, 1 x Mic In)" },
        // Source bug: splitLine splits between "1 x" and "PS/2 keyboard"/"PS/2 mouse",
        // and toItem("1 x") matches the (?=\s[a-z\d]) branch of COUNTED.
        { count: 1, text: "x" },
        { text: "PS/2 keyboard" },
        { count: 1, text: "x" },
        { text: "PS/2 mouse" },
        { count: 2, text: "USB 2.0" },
        { count: 2, text: "USB 3.0" },
      ]);
    });
  });

  describe("collect", () => {
    it("collects rows and reports issues with explicit or formatted labels", () => {
      const { context, issues } = makeContext();
      const items = [{ count: 2, text: "ok" }, { count: 3, text: "bad" }, { text: "custom" }];

      const rows = collect(
        items,
        (item) => {
          if (item.text === "ok") return { rows: [`row:${item.count}`] };
          if (item.text === "bad") return { issue: { reason: "failed" } };
          return { issue: { reason: "custom reason", value: "override" } };
        },
        "test_field",
        context
      );

      expect(rows).toEqual(["row:2"]);
      expect(issues).toEqual([
        { field: "test_field", reason: "failed", value: "3 x bad" },
        { field: "test_field", reason: "custom reason", value: "override" },
      ]);
    });
  });
});
