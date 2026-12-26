import { z } from "zod";

import { Primitive } from "../../interface";
import { FilterOptions } from "../../utils";
import * as Accessory from "../info/AccessorySpec";

export const Label = "Accessory";

export const Summary = z
  .object({
    type: Accessory.Type,
    interface: Primitive.String,
  })
  .partial();

export type Summary = z.infer<typeof Summary>;

export const Filter = z
  .object({
    type: FilterOptions(Accessory.Type),
  })
  .partial();

export type Filter = z.infer<typeof Filter>;

export type Attribute = keyof Required<Summary & Filter>;

export const AttributeLabels: { [key in Attribute]: string } = {
  type: "Type",
  interface: "Interface",
};
