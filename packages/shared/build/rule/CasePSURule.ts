import { Infos, Products } from "../../part";
import { IssueDraft, issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  psu_form_factor: [Products.PSU, Infos.PSU_SPEC, "form_factor"],
  case_psu_support: [Products.CASE, Infos.CASE_PSU, "psu_support"],

  psu_length: [Products.PSU, Infos.PSU_SPEC, "length"],
  case_psu_length: [Products.CASE, Infos.CASE_SPEC, "max_psu_length"],
} as const;

const CasePSURule: AttributeRule<typeof attributes> = {
  name: "Case PSU Compatibility Rule",

  attributes,

  validate(build) {
    const { psu_form_factor, psu_length, case_psu_length } = build;
    const case_psu_support = build.case_psu_support ?? [];

    const issues: IssueDraft<keyof typeof attributes>[] = [];

    if (psu_form_factor && case_psu_support.length > 0) {
      if (!case_psu_support.includes(psu_form_factor)) {
        issues.push(
          issue(
            "CASE_PSU_FORM_FACTOR_UNSUPPORTED",
            { formFactor: psu_form_factor },
            { attribute: "psu_form_factor" },
            { attribute: "case_psu_support" }
          )
        );
      }
    } else {
      issues.push(...missingSpecs(attributes, build, ["psu_form_factor", "case_psu_support"]));
    }

    if (psu_length && case_psu_length) {
      if (case_psu_length < psu_length) {
        issues.push(
          issue(
            "PSU_TOO_LONG",
            { length: psu_length, maxLength: case_psu_length },
            { attribute: "psu_length" },
            { attribute: "case_psu_length" }
          )
        );
      }
    } else {
      issues.push(...missingSpecs(attributes, build, ["psu_length", "case_psu_length"]));
    }

    return issues;
  },

  filter(build) {
    const { psu_form_factor, psu_length, case_psu_support, case_psu_length } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (psu_length) {
      result.case_psu_length = [psu_length, Number.MAX_VALUE];
    }

    if (psu_form_factor) {
      result.case_psu_support = [psu_form_factor];
    }

    if (case_psu_support && case_psu_support.length > 0) {
      result.psu_form_factor = case_psu_support.filter((formFactor) => formFactor !== undefined);
    }

    if (case_psu_length) {
      result.psu_length = [0, case_psu_length];
    }

    return result;
  },
};

export default CasePSURule;
