import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  psu_wattage: [Products.PSU, Infos.PSU_SPEC, "wattage"],
  graphic_card_minimum_psu: [Products.GRAPHIC_CARD, Infos.GRAPHIC_CARD_SPEC, "minimum_psu"],
} as const;

/**
 * The PSU must have the wattage which the maker of the graphic card asks for.
 * That number already counts a usual CPU and the rest of the computer.
 */
const PSUGraphicCardRule: AttributeRule<typeof attributes> = {
  name: "PSU Graphic Card Wattage Rule",

  attributes,

  validate(build) {
    const { psu_wattage, graphic_card_minimum_psu } = build;

    const issues = missingSpecs(attributes, build, ["psu_wattage", "graphic_card_minimum_psu"]);

    if (!psu_wattage) return issues;

    graphic_card_minimum_psu?.forEach((minimum, index) => {
      if (!minimum || minimum <= psu_wattage) return;

      issues.push(
        issue(
          "PSU_WATTAGE_TOO_LOW",
          { wattage: psu_wattage, minimum },
          { attribute: "psu_wattage" },
          { attribute: "graphic_card_minimum_psu", index }
        )
      );
    });

    return issues;
  },

  filter(build) {
    const { psu_wattage, graphic_card_minimum_psu } = build;
    const result: ReturnType<typeof this.filter> = {};

    const minimum = Math.max(0, ...(graphic_card_minimum_psu ?? []).map((value) => value ?? 0));
    if (minimum > 0) result.psu_wattage = [minimum, Number.MAX_SAFE_INTEGER];

    if (psu_wattage) result.graphic_card_minimum_psu = [0, psu_wattage];

    return result;
  },
};

export default PSUGraphicCardRule;
