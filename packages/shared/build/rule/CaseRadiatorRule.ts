import { FormFactor } from "../../interface";
import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  aio_radiator: [Products.AIO, Infos.RADIATOR_SPEC, "form_factor"],
  case_radiator_support: [Products.CASE, Infos.CASE_RADIATOR, "form_factor"],
} as const;

/** The width of the fans of a radiator: 360 is three fans of 120, 280 is two of 140. */
const fanWidth = (radiator: string) => (Number(radiator) % 140 === 0 ? 140 : 120);

/**
 * A place for a radiator also takes the shorter ones with the same fans:
 * several cases only list 360, and a 240 radiator fits there.
 */
const fits = (radiator: string, place: string) =>
  fanWidth(radiator) === fanWidth(place) && Number(radiator) <= Number(place);

const CaseRadiatorRule: AttributeRule<typeof attributes> = {
  name: "Case Radiator Compatibility Rule",

  attributes,

  validate(build) {
    const { aio_radiator, case_radiator_support } = build;

    if (!aio_radiator || !case_radiator_support?.length)
      return missingSpecs(attributes, build, ["aio_radiator", "case_radiator_support"]);

    if (case_radiator_support.some((place) => place && fits(aio_radiator, place))) return [];

    return [
      issue<"CASE_RADIATOR_UNSUPPORTED", keyof typeof attributes>(
        "CASE_RADIATOR_UNSUPPORTED",
        { formFactor: aio_radiator },
        { attribute: "aio_radiator" },
        { attribute: "case_radiator_support" }
      ),
    ];
  },

  filter(build) {
    const { aio_radiator, case_radiator_support } = build;
    const sizes = FormFactor.Radiator.options;
    const result: ReturnType<typeof this.filter> = {};

    if (aio_radiator) {
      result.case_radiator_support = sizes.filter((place) => fits(aio_radiator, place));
    }

    if (case_radiator_support && case_radiator_support.length > 0) {
      result.aio_radiator = sizes.filter((radiator) =>
        case_radiator_support.some((place) => place && fits(radiator, place))
      );
    }

    return result;
  },
};

export default CaseRadiatorRule;
