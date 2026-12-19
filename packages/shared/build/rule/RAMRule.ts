import { AttributeRule, BuildAttributeValue, BuildValidateResult } from "../utils";
import { Infos, Products } from "../../part";

const attributes = {
  main_board_interface: [Products.MAIN, Infos.MAIN_SPEC, "ram_interface"],
  main_board_form_factor: [Products.MAIN, Infos.MAIN_SPEC, "ram_form_factor"],
  main_board_slot: [Products.MAIN, Infos.MAIN_SPEC, "ram_slot"],

  rams: [Products.RAM, Infos.RAM_SPEC],
} as const;

type RAMResult = BuildValidateResult<typeof attributes>;

/**
 * Check one RAM kit against the mainboard.
 * @returns The incompatibility and missing information messages of the kit.
 */
function RAMValidate(
  ram: BuildAttributeValue<typeof attributes, "rams">,
  ram_interface: BuildAttributeValue<typeof attributes, "main_board_interface">,
  form_factor: BuildAttributeValue<typeof attributes, "main_board_form_factor">
) {
  const incompatible: string[] = [];
  const missing: string[] = [];

  if (!ram) {
    missing.push("No RAM information.");
    return { incompatible, missing };
  }

  if (!ram.interface) {
    missing.push("RAM interface is not specified.");
  } else if (ram_interface && ram.interface !== ram_interface) {
    incompatible.push(
      `The RAM interface ${ram.interface} is not compatible with the mainboard interface ${ram_interface}.`
    );
  }

  if (!ram.form_factor) {
    missing.push("RAM form factor is not specified.");
  } else if (form_factor && ram.form_factor !== form_factor) {
    incompatible.push(
      `The RAM form factor ${ram.form_factor} is not compatible with the mainboard form factor ${form_factor}.`
    );
  }

  if (!ram.kit) missing.push("RAM kit is not specified.");

  return { incompatible, missing };
}

const hasMessage = (result: RAMResult) =>
  Object.values(result).some((value) =>
    Array.isArray(value) ? value.some((item) => item && item.length > 0) : Boolean(value)
  );

const RAMRule: AttributeRule<typeof attributes> = {
  name: "RAM Compatibility Rule",

  attributes,

  validate(build) {
    const incompatible: RAMResult = {};
    const missing: RAMResult = {};
    const { main_board_interface, main_board_form_factor, main_board_slot, rams } = build;

    if (!main_board_interface) {
      missing.main_board_interface = "Mainboard ram interface is not specified.";
    }

    if (!main_board_form_factor) {
      missing.main_board_form_factor = "Mainboard ram form factor is not specified.";
    }

    if (!main_board_slot) {
      missing.main_board_slot = "Mainboard ram slot is not specified.";
    }

    if (rams && rams.length > 0) {
      const results = rams.map((ram) =>
        RAMValidate(ram, main_board_interface, main_board_form_factor)
      );

      incompatible.rams = results.map(({ incompatible }) =>
        incompatible.length > 0 ? incompatible : undefined
      );
      missing.rams = results.map(({ missing }) => (missing.length > 0 ? missing : undefined));
    }

    const totalRAMKits = rams?.reduce((acc, ram) => acc + (ram?.kit ?? 0), 0) ?? 0;
    if (main_board_slot && totalRAMKits > main_board_slot)
      incompatible.main_board_slot = `The total RAM stick(s): ${totalRAMKits} exceed the mainboard's ${main_board_slot} RAM slot capacity.`;

    if (!hasMessage(incompatible) && !hasMessage(missing)) return;

    return {
      incompatible: hasMessage(incompatible) ? incompatible : undefined,
      missing: hasMessage(missing) ? missing : undefined,
    };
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
