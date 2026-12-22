import { Infos, Products } from "../../part";
import { IssueDraft, issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  main_board_interface: [Products.MAIN, Infos.MAIN_SPEC, "ram_interface"],
  main_board_form_factor: [Products.MAIN, Infos.MAIN_SPEC, "ram_form_factor"],
  main_board_slot: [Products.MAIN, Infos.MAIN_SPEC, "ram_slot"],

  rams: [Products.RAM, Infos.RAM_SPEC],
} as const;

type Key = keyof typeof attributes;

const RAMRule: AttributeRule<typeof attributes> = {
  name: "RAM Compatibility Rule",

  attributes,

  validate(build) {
    const { main_board_interface, main_board_form_factor, main_board_slot, rams } = build;

    const issues: IssueDraft<Key>[] = missingSpecs(attributes, build, [
      "main_board_interface",
      "main_board_form_factor",
      "main_board_slot",
      "rams",
    ]);

    rams?.forEach((ram, index) => {
      if (!ram) return; // Reported as a missing spec above.

      const target = { attribute: "rams", index } as const;
      const spec = (attribute: string) =>
        issue<"SPEC_MISSING", Key>(
          "SPEC_MISSING",
          { product: Products.RAM, info: Infos.RAM_SPEC, attribute },
          target
        );

      if (!ram.interface) {
        issues.push(spec("interface"));
      } else if (main_board_interface && ram.interface !== main_board_interface) {
        issues.push(
          issue(
            "RAM_INTERFACE_MISMATCH",
            { ramInterface: ram.interface, mainboardInterface: main_board_interface },
            target,
            { attribute: "main_board_interface" }
          )
        );
      }

      if (!ram.form_factor) {
        issues.push(spec("form_factor"));
      } else if (main_board_form_factor && ram.form_factor !== main_board_form_factor) {
        issues.push(
          issue(
            "RAM_FORM_FACTOR_MISMATCH",
            { ramFormFactor: ram.form_factor, mainboardFormFactor: main_board_form_factor },
            target,
            { attribute: "main_board_form_factor" }
          )
        );
      }

      if (!ram.kit) issues.push(spec("kit"));
    });

    const totalRAMKits = rams?.reduce((acc, ram) => acc + (ram?.kit ?? 0), 0) ?? 0;
    if (main_board_slot && totalRAMKits > main_board_slot) {
      issues.push(
        issue(
          "RAM_SLOT_EXCEEDED",
          { sticks: totalRAMKits, slots: main_board_slot },
          { attribute: "main_board_slot" },
          { attribute: "rams" }
        )
      );
    }

    return issues;
  },

  filter(build) {
    const { main_board_interface, main_board_form_factor, main_board_slot, rams } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (main_board_interface) {
      result.rams = { ...result.rams, interface: [main_board_interface] };
    }

    if (main_board_form_factor) {
      result.rams = { ...result.rams, form_factor: [main_board_form_factor] };
    }

    if (main_board_slot) {
      const vacantSlots =
        rams?.reduce((acc, curr) => acc - (curr?.kit ?? 0), main_board_slot) ?? main_board_slot;

      // Only offer RAM kits that fit into the remaining slots.
      result.rams = { ...result.rams, kit: [0, Math.max(vacantSlots, 0)] };
    }

    if (rams && rams.length > 0) {
      const ram_form_factors = rams
        .map((ram) => ram && ram.form_factor)
        .filter((val) => val !== undefined);
      if (ram_form_factors.length > 0)
        result.main_board_form_factor = ram_form_factors.filter((val) => val !== undefined);

      const ram_interfaces = rams
        .map((ram) => ram && ram.interface)
        .filter((val) => val !== undefined);
      if (ram_interfaces.length > 0)
        result.main_board_interface = ram_interfaces.filter((val) => val !== undefined);

      const ram_kits = rams.reduce((acc, ram) => acc + (ram?.kit ?? 0), 0);
      // The mainboard needs at least as many slots as the selected RAM sticks.
      if (ram_kits > 0) result.main_board_slot = [ram_kits, Number.MAX_SAFE_INTEGER];
    }

    return result;
  },
};

export default RAMRule;
