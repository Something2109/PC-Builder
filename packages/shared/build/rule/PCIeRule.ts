import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  graphic_card_pcie: [Products.GRAPHIC_CARD, Infos.GRAPHIC_CARD_SPEC, "pcie"],
  mainboard_pcie: [Products.MAIN, Infos.MAIN_PCIE],
} as const;

const PCIeRule: AttributeRule<typeof attributes> = {
  name: "PCIe Compatibility Rule",

  attributes,

  validate(build) {
    const { mainboard_pcie } = build;

    // PCIe is backward compatible, so only the slot of the mainboard matters.
    if (!mainboard_pcie?.length) return missingSpecs(attributes, build, ["mainboard_pcie"]);

    const hasX16Slot = mainboard_pcie.some((slot) => slot?.width === "x16" && slot.count > 0);
    if (hasX16Slot) return [];

    return [
      issue<"PCIE_X16_SLOT_MISSING", keyof typeof attributes>(
        "PCIE_X16_SLOT_MISSING",
        {},
        { attribute: "mainboard_pcie" },
        { attribute: "graphic_card_pcie" }
      ),
    ];
  },

  filter(build) {
    const { graphic_card_pcie } = build;
    const result: ReturnType<typeof this.filter> = {};

    // A graphic card needs a PCIe x16 slot on the mainboard.
    if (graphic_card_pcie && graphic_card_pcie.length > 0) {
      result.mainboard_pcie = {
        width: ["x16"],
      };
    }

    // PCIe is backward compatible: any graphic card works in any x16 slot
    // (only the bandwidth is limited), so graphic cards are not filtered by version.

    return result;
  },
};

export default PCIeRule;
