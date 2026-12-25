import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule } from "../utils";

const attributes = {
  psu_wattage: [Products.PSU, Infos.PSU_SPEC, "wattage"],
  cpu_tdp: [Products.CPU, Infos.CPU_PERF, "tdp"],
  graphic_card_tdp: [Products.GRAPHIC_CARD, Infos.GPU_PERF, "tdp"],
} as const;

const sum = (values?: readonly (number | null | undefined)[]) =>
  (values ?? []).reduce<number>((acc, value) => acc + (value ?? 0), 0);

/**
 * The CPU and the graphic cards together must not draw more than the PSU gives.
 * It catches what the minimum PSU of one card cannot: several cards, or a server CPU.
 *
 * Many cards have no TDP, so the sum is the least the parts draw: the rule reports
 * only what is certain, and leaves the missing data to {@link PSUGraphicCardRule}.
 */
const PSUPowerRule: AttributeRule<typeof attributes> = {
  name: "PSU Power Rule",

  attributes,

  validate(build) {
    const { psu_wattage, cpu_tdp, graphic_card_tdp } = build;
    const power = (cpu_tdp ?? 0) + sum(graphic_card_tdp);

    if (!psu_wattage || power <= psu_wattage) return [];

    return [
      issue<"PSU_POWER_EXCEEDED", keyof typeof attributes>(
        "PSU_POWER_EXCEEDED",
        { wattage: psu_wattage, power },
        { attribute: "psu_wattage" },
        { attribute: "cpu_tdp" },
        { attribute: "graphic_card_tdp" }
      ),
    ];
  },

  filter(build) {
    const power = (build.cpu_tdp ?? 0) + sum(build.graphic_card_tdp);

    // Only the PSU is filtered: filtering by TDP would hide every part without one.
    return power > 0 ? { psu_wattage: [power, Number.MAX_SAFE_INTEGER] } : {};
  },
};

export default PSUPowerRule;
