import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  graphic_card_length: [Products.GRAPHIC_CARD, Infos.GRAPHIC_CARD_SPEC, "length"],
  case_max_graphic_card_length: [Products.CASE, Infos.CASE_SPEC, "max_graphic_card_length"],
} as const;

const CaseGraphicCardRule: AttributeRule<typeof attributes> = {
  name: "Case Graphic Card Length Rule",

  attributes,

  validate(build) {
    const { graphic_card_length, case_max_graphic_card_length } = build;

    const issues = missingSpecs(attributes, build, [
      "graphic_card_length",
      "case_max_graphic_card_length",
    ]);

    if (!case_max_graphic_card_length) return issues;

    graphic_card_length?.forEach((length, index) => {
      if (!length || length <= case_max_graphic_card_length) return;

      issues.push(
        issue(
          "GRAPHIC_CARD_TOO_LONG",
          { length, maxLength: case_max_graphic_card_length },
          { attribute: "graphic_card_length", index },
          { attribute: "case_max_graphic_card_length" }
        )
      );
    });

    return issues;
  },

  /**
   * The cases are not filtered: that hides the ones without the value, which are all of them
   * until the catalog is filled again. The validation still tells when a case is too short.
   */
  filter({ case_max_graphic_card_length }) {
    return case_max_graphic_card_length
      ? { graphic_card_length: [0, case_max_graphic_card_length] }
      : {};
  },
};

export default CaseGraphicCardRule;
