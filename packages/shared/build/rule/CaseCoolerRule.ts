import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  // The whole cooler is saved as the radiator: the height of the fan is its thickness.
  cooler_height: [Products.COOLER, Infos.RADIATOR_SPEC, "height"],
  case_max_cooler_height: [Products.CASE, Infos.CASE_SPEC, "max_cooler_height"],
} as const;

const CaseCoolerRule: AttributeRule<typeof attributes> = {
  name: "Case Cooler Height Rule",

  attributes,

  validate(build) {
    const { cooler_height, case_max_cooler_height } = build;

    if (!cooler_height || !case_max_cooler_height)
      return missingSpecs(attributes, build, ["cooler_height", "case_max_cooler_height"]);

    if (cooler_height <= case_max_cooler_height) return [];

    return [
      issue<"COOLER_TOO_TALL", keyof typeof attributes>(
        "COOLER_TOO_TALL",
        { height: cooler_height, maxHeight: case_max_cooler_height },
        { attribute: "cooler_height" },
        { attribute: "case_max_cooler_height" }
      ),
    ];
  },

  filter(build) {
    const { cooler_height, case_max_cooler_height } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (cooler_height) result.case_max_cooler_height = [cooler_height, Number.MAX_SAFE_INTEGER];
    if (case_max_cooler_height) result.cooler_height = [0, case_max_cooler_height];

    return result;
  },
};

export default CaseCoolerRule;
