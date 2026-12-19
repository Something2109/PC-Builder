import { AttributeRule } from "../utils";
import { Infos, Products } from "../../part";

const attributes = {
  graphic_card_pcie: [Products.GRAPHIC_CARD, Infos.GRAPHIC_CARD_SPEC, "pcie"],
  mainboard_pcie: [Products.MAIN, Infos.MAIN_PCIE],
} as const;

const PCIeRule: AttributeRule<typeof attributes> = {
  name: "PCIe Compatibility Rule",

  attributes,

  validate(build) {
    const { graphic_card_pcie, mainboard_pcie } = build;

    if (!mainboard_pcie || !graphic_card_pcie)
      return "Not enough information to validate PCIe compatibility.";

    const hasX16Slot = mainboard_pcie.some((slot) => slot?.width === "x16" && slot.count > 0);
    if (!hasX16Slot) return "The mainboard has no PCIe x16 slot for the graphic card.";

    return;
  },

  filter(build) {
    const { graphic_card_pcie, mainboard_pcie } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (graphic_card_pcie && graphic_card_pcie.length > 0) {
      result.mainboard_pcie = {
        width: ["x16"],
      };
    }

    if (mainboard_pcie && mainboard_pcie.length > 0) {
      const versions = mainboard_pcie
        .filter((val) => val && val.width === "x16" && val.count > 0)
        .map((val) => val!.version)
        .filter((version): version is number => typeof version === "number");

      if (versions.length > 0) result.graphic_card_pcie = [0, Math.max(...versions)];
    }

    return result;
  },
};

export default PCIeRule;
