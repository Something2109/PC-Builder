import { CodeCategory, IssueCode, IssueParams } from "@pc-builder/shared/build/issue";
import { Infos, Products } from "@pc-builder/shared/part";
import { renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { messagesOf } from "@/i18n/messages";

import { useIssueText } from "./useIssueText";

const PARAMS: { [Code in IssueCode]: IssueParams[Code] } = {
  PART_REQUIRED: { product: Products.PSU },
  STORAGE_REQUIRED: {},
  GRAPHIC_CARD_REQUIRED: {},
  COOLER_REQUIRED: {},
  CUSTOM_LOOP_PART_REQUIRED: { product: Products.PUMP },
  COOLER_MULTIPLE: {},
  CPU_SOCKET_MISMATCH: { cpuSocket: "AM5", mainboardSocket: "LGA1700" },
  COOLER_SOCKET_UNSUPPORTED: { product: Products.COOLER, mainboardSocket: "AM5" },
  RAM_INTERFACE_MISMATCH: { ramInterface: "DDR4", mainboardInterface: "DDR5" },
  RAM_FORM_FACTOR_MISMATCH: { ramFormFactor: "SODIMM", mainboardFormFactor: "DIMM" },
  PCIE_X16_SLOT_MISSING: {},
  CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED: { formFactor: "E-ATX" },
  CASE_PSU_FORM_FACTOR_UNSUPPORTED: { formFactor: "SFX" },
  PSU_TOO_LONG: { length: 180, maxLength: 160 },
  COOLER_TOO_TALL: { height: 165, maxHeight: 155 },
  GRAPHIC_CARD_TOO_LONG: { length: 336, maxLength: 320 },
  CASE_RADIATOR_UNSUPPORTED: { formFactor: "360" },
  RAM_SLOT_EXCEEDED: { sticks: 4, slots: 2 },
  M2_SLOT_EXCEEDED: { drives: 3, slots: 1 },
  PSU_WATTAGE_TOO_LOW: { wattage: 550, minimum: 1000 },
  PSU_POWER_EXCEEDED: { wattage: 550, power: 1200 },
  SPEC_MISSING: { product: Products.CPU, info: Infos.CPU_SPEC, attribute: "total_cores" },
};
const codes = Object.keys(CodeCategory) as IssueCode[];

const vietnamese = ({ children }: { children: ReactNode }) => (
  <I18nProvider locale="vi" messages={messagesOf("vi")}>
    {children}
  </I18nProvider>
);

describe("useIssueText in Vietnamese", () => {
  const { issueText, categoryText } = renderHook(useIssueText, { wrapper: vietnamese }).result
    .current;
  const textOf = <Code extends IssueCode>(code: Code, params: IssueParams[Code] = PARAMS[code]) =>
    issueText({ code, params, message: "in English" } as Parameters<typeof issueText>[0]);

  it.each(codes)("says %s with everything it carries", (code) => {
    const text = textOf(code);

    expect(text).not.toBe("in English");
    expect(text).not.toMatch(/[{}]/);
    const values = Object.entries(PARAMS[code]).filter(
      ([key]) => !["product", "info", "attribute"].includes(key)
    );
    values.forEach(([, value]) => expect(text).toContain(String(value)));
  });

  it("names the products and the specifications", () => {
    expect(textOf("PART_REQUIRED")).toBe("Cần có nguồn.");
    expect(textOf("COOLER_SOCKET_UNSUPPORTED")).toBe(
      "Tản nhiệt khí không hỗ trợ socket AM5 của mainboard."
    );
    expect(textOf("SPEC_MISSING")).toBe("CPU chưa có thông tin số nhân.");
    expect(textOf("SPEC_MISSING", { product: Products.CASE, info: Infos.CASE_RADIATOR })).toBe(
      "Vỏ case chưa có thông tin radiator lắp được."
    );
  });

  it("has a name for every category", () => {
    Object.values(CodeCategory).forEach((category) =>
      expect(categoryText(category)).not.toBe(category)
    );
  });

  it("shows the message of the backend for a code it does not know", () => {
    expect(textOf("NEW_CODE" as IssueCode, {} as never)).toBe("in English");
  });
});

it("says the same as the backend in English", () => {
  const { issueText } = renderHook(useIssueText).result.current;

  expect(
    issueText({ code: "RAM_SLOT_EXCEEDED", params: PARAMS.RAM_SLOT_EXCEEDED, message: "" })
  ).toBe("The total RAM stick(s): 4 exceed the mainboard's 2 RAM slot capacity.");
  expect(issueText({ code: "NEW_CODE" as never, params: {}, message: "A new problem." })).toBe(
    "A new problem."
  );
});
