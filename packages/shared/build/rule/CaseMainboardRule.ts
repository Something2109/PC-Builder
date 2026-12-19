import { Infos, Products } from "../../part";
import { IssueDraft, issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  mainboard_form_factor: [Products.MAIN, Infos.MAIN_SPEC, "form_factor"],
  case_main_support: [Products.CASE, Infos.CASE_MAIN, "form_factor"],
} as const;

const CaseMainboardRule: AttributeRule<typeof attributes> = {
  name: "Case Mainboard Compatibility Rule",

  attributes,

  validate(build) {
    const { mainboard_form_factor, case_main_support } = build;

    if (!mainboard_form_factor || !case_main_support?.length)
      return missingSpecs(attributes, build, ["mainboard_form_factor", "case_main_support"]);

    const issues: IssueDraft<keyof typeof attributes>[] = [];

    if (!case_main_support.includes(mainboard_form_factor)) {
      issues.push(
        issue(
          "CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED",
          { formFactor: mainboard_form_factor },
          { attribute: "mainboard_form_factor" },
          { attribute: "case_main_support" }
        )
      );
    }

    return issues;
  },

  filter(build) {
    const { case_main_support, mainboard_form_factor } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (mainboard_form_factor) {
      result.case_main_support = [mainboard_form_factor];
    }

    if (case_main_support && case_main_support.length > 0) {
      result.mainboard_form_factor = case_main_support.filter(
        (formFactor) => formFactor !== undefined
      );
    }

    return result;
  },
};

export default CaseMainboardRule;
