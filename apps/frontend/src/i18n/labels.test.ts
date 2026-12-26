import { Case, ExternalPorts, InternalConnectors } from "@pc-builder/shared/interface";
import Part, { Information, Product } from "@pc-builder/shared/part";
import { describe, expect, it } from "vitest";

import { createLabels } from "./labels";
import { messagesOf } from "./messages";

/** What the Vietnamese shops write in English too, and what no visitor sees. */
const KEPT_IN_ENGLISH = [
  ...["CPU", "GPU", "Mainboard", "RAM", "Radiator"],
  ...["Socket", "Chipset", "TDP", "L1 Cache", "L2 Cache", "L3 Cache"],
  ...["ROPs", "TMUs", "Execution Unit", "DirectX", "OpenGL", "OpenCL", "Vulkan", "CUDA"],
  ...["TBW", "FPI", "RGB"],
  ...["ID", "Slug"],
];

const names = new Set([
  ...Object.values(Product.Label),
  ...Object.values(Product.AttributeLabels).flatMap((labels) => Object.values(labels)),
  ...Object.values(Information.Label),
  ...Object.values(Information.Labels).flatMap((labels) => Object.values(labels)),
  ...Object.values(Part.Label),
  // Values which are plain words.
  ...Case.HardDrivePlace.options,
  ...ExternalPorts.Type.options,
  ...InternalConnectors.PCIe.Controller.options,
]);

/** The names shown together, in one table. */
const tables = [...Object.values(Product.AttributeLabels), ...Object.values(Information.Labels)];

describe("the Vietnamese names", () => {
  const { labels } = messagesOf("vi");

  it("has every name of the shared package, or keeps it in English on purpose", () => {
    const untranslated = [...names].filter((name) => !(name in labels));
    expect(untranslated.sort()).toEqual(KEPT_IN_ENGLISH.sort());
  });

  it("never gives one name to two rows of a table", () => {
    for (const table of tables) {
      const english = new Set(Object.values(table));
      const vietnamese = new Set([...english].map((name) => labels[name] ?? name));
      expect(english.size, [...vietnamese].join()).toBe(vietnamese.size);
    }
  });

  it("has no name left from an older version", () => {
    expect(Object.keys(labels).filter((name) => !names.has(name))).toEqual([]);
  });
});

describe("createLabels", () => {
  it("writes a name as a title, inside of a sentence, and for several", () => {
    const label = createLabels(messagesOf("vi").labels, "vi");

    expect(label("PSU")).toBe("Nguồn");
    expect(label.inline("PSU")).toBe("nguồn");
    expect(label.plural("PSU")).toBe("nguồn");
    // An acronym, or a name without a translation.
    expect(label.inline("Max PSU Length")).toBe("chiều dài nguồn tối đa");
    expect(label.inline("CPU")).toBe("CPU");
    expect(label("toString")).toBe("toString");
  });

  it("keeps the English names as they are", () => {
    const label = createLabels(messagesOf("en").labels, "en");

    expect(label("Graphic Card")).toBe("Graphic Card");
    expect(label.inline("Graphic Card")).toBe("Graphic Card");
    expect(label.plural("Graphic Card")).toBe("Graphic Cards");
  });
});
