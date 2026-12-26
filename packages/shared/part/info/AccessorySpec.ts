import { z } from "zod";

import { Primitive } from "../../interface";
import { createDTO, createModel } from "../../utils";

/** What the accessory is. One product holds them all: the brands tell little more than this. */
export const Type = z.enum([
  "Wi-Fi Card",
  "LAN Card",
  "Thunderbolt Card",
  "USB Card",
  "Storage Adapter",
  "TPM Module",
  "GPU Bridge",
  "GPU Holder",
  "Riser Cable",
  "Front Panel",
  "Audio",
  "UPS",
  "Other",
]);

export type Type = z.infer<typeof Type>;

const Info = z.object({
  type: Type,
  /** How it is connected, e.g. `PCIe 3.0 x4`. */
  interface: Primitive.String,
  /** The chip of the accessory, e.g. `Marvell AQtion AQC113C`. */
  controller: Primitive.String,
});

export type Info = z.infer<typeof Info>;

export const Label: { [key in keyof Info]: string } = {
  type: "Type",
  interface: "Interface",
  controller: "Controller",
};

const Model = createModel(Info);

export type Model = z.infer<typeof Model>;

const DTO = createDTO(Info);

export type DTO = z.infer<typeof DTO>;

export const Schemas = { Info, Model, DTO };
