import { InternalConnectors } from "../../interface";
import { Infos, Products } from "../../part";
import { issue } from "../issue/code";
import { AttributeRule, missingSpecs } from "../utils";

const attributes = {
  mainboard_storage: [Products.MAIN, Infos.MAIN_STORAGE],
  ssds: [Products.SSD, Infos.SSD_SPEC],
} as const;

type Key = keyof typeof attributes;

const M2 = "M.2 PCIe" satisfies InternalConnectors.Storage.SSD;

type Values = Parameters<AttributeRule<typeof attributes>["validate"]>[0];

/**
 * The drives which need an M.2 slot with PCIe. M.2 drives with SATA are left out:
 * some mainboards have a slot only for them, which the stored slots do not tell.
 */
const countDrives = (ssds: Values["ssds"] | undefined) =>
  ssds?.filter((ssd) => ssd?.interface === M2).length ?? 0;

/** A mainboard whose storage is known but lists no M.2 slot has none. */
const countSlots = (storage: Values["mainboard_storage"]) =>
  storage.reduce((acc, slot) => (slot?.form_factor === M2 ? acc + (slot.count ?? 1) : acc), 0);

const M2SlotRule: AttributeRule<typeof attributes> = {
  name: "M.2 Slot Rule",

  attributes,

  validate(build) {
    const { mainboard_storage, ssds } = build;
    const issues = (ssds ?? []).flatMap((ssd, index) =>
      ssd?.interface
        ? []
        : [
            issue<"SPEC_MISSING", Key>(
              "SPEC_MISSING",
              { product: Products.SSD, info: Infos.SSD_SPEC, attribute: "interface" },
              { attribute: "ssds", index }
            ),
          ]
    );

    const drives = countDrives(ssds);
    if (drives === 0) return issues;

    if (!mainboard_storage?.length)
      return [...issues, ...missingSpecs(attributes, build, ["mainboard_storage"])];

    const slots = countSlots(mainboard_storage);
    if (drives <= slots) return issues;

    const targets = ssds.flatMap((ssd, index) =>
      ssd?.interface === M2 ? [{ attribute: "ssds" as const, index }] : []
    );

    return [
      ...issues,
      issue<"M2_SLOT_EXCEEDED", Key>(
        "M2_SLOT_EXCEEDED",
        { drives, slots },
        { attribute: "mainboard_storage" },
        ...targets
      ),
    ];
  },

  filter(build) {
    const { mainboard_storage, ssds } = build;
    const result: ReturnType<typeof this.filter> = {};
    const drives = countDrives(ssds);

    if (drives > 0) {
      result.mainboard_storage = { form_factor: [M2], count: [drives, Number.MAX_SAFE_INTEGER] };
    }

    // Every M.2 slot is taken: only offer the drives with another connector.
    if (mainboard_storage?.length && countSlots(mainboard_storage) <= drives) {
      result.ssds = {
        interface: InternalConnectors.Storage.SSD.options.filter((option) => option !== M2),
      };
    }

    return result;
  },
};

export default M2SlotRule;
