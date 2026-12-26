import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { messagesOf } from "./messages";
import { createTranslator, Text } from "./translate";

const en = {
  hello: "Hello",
  remove: "Remove {name}, {name}",
  parts: { one: "{count} part of {total}", other: "{count} parts of {total}" },
} as const;

describe("createTranslator", () => {
  const t = createTranslator<typeof en>(en, "en");
  const vi = createTranslator<typeof en>(
    { hello: "Xin chào", remove: "Bỏ {name}", parts: "{count}/{total} linh kiện" },
    "vi"
  );

  it("fills the parameters, as they are", () => {
    expect(t("hello")).toBe("Hello");
    expect(t("remove", { name: "$& {name}" })).toBe("Remove $& {name}, $& {name}");
  });

  it("chooses the plural by the count", () => {
    expect(t("parts", { count: 1, total: 3 })).toBe("1 part of 3");
    expect(t("parts", { count: 0, total: 3 })).toBe("0 parts of 3");
    expect(vi("parts", { count: 1, total: 3 })).toBe("1/3 linh kiện");
  });

  it("writes the numbers of the language", () => {
    expect(t("parts", { count: 1234, total: 1.5 })).toBe("1,234 parts of 1.5");
    expect(vi("parts", { count: 1234, total: 1.5 })).toBe("1.234/1,5 linh kiện");
  });

  it("puts elements in a text", () => {
    const { container } = render(<p>{t.rich("remove", { name: <b>CPU</b> })}</p>);
    expect(container.innerHTML).toBe("<p>Remove <b>CPU</b>, <b>CPU</b></p>");
  });
});

/** The names in braces of every form of a text. */
function paramsOf(text: Text) {
  const forms = typeof text === "string" ? [text] : [text.one, text.other];
  return forms.map((form) => new Set(form.match(/\{\w+\}/g)));
}

// The types prove that every text is there. They do not see what is in it.
describe("the Vietnamese texts", () => {
  const texts = Object.entries(messagesOf("en")).flatMap(([feature, keys]) => {
    const translated = messagesOf("vi")[feature as keyof typeof keys] as Record<string, Text>;
    return Object.entries(keys as Record<string, Text>).map(
      ([key, text]) => [`${feature}.${key}`, text, translated[key]] as const
    );
  });

  it.each(texts)("%s has the parameters of the English one", (_name, english, vietnamese) => {
    const known = paramsOf(english).at(-1);
    paramsOf(vietnamese).forEach((params) => expect(params).toEqual(known));
  });
});
