import { z } from "zod";

import { Primitive } from "../interface";
import { createDTO, createModel, FilterOptions } from "../utils";
import { Reference } from "./brand";
import { InfoType, AttributeType } from "./infer";
import * as Information from "./info";
import * as Product from "./product";

export * as Infer from "./infer";

export { UUID, isUUID } from "../interface";

export const BasicInfo = z.object({
  id: Primitive.String,

  part: z.enum(Product.Name),
  name: Primitive.String,
  code_name: Primitive.String,
  slug: Primitive.String,
  brand: Primitive.String,
  series: Primitive.String,

  launch_date: z.coerce.date(),
  url: Primitive.String.url(),
  image_url: Primitive.String.url(),
});

export type BasicInfo = z.infer<typeof BasicInfo>;

export const Label: { [key in Required<keyof BasicInfo>]: string } = {
  id: "ID",
  part: "Product Type",
  name: "Name",
  code_name: "Code Name",
  slug: "Slug",
  brand: "Brand",
  series: "Series",

  launch_date: "Launch Date",
  url: "Brand URL",
  image_url: "Image URL",
};

const BasicSummarySchema = BasicInfo.pick({
  id: true,
  part: true,
  name: true,
  slug: true,
  brand: true,
  series: true,
  image_url: true,
});

const BasicFilterSchema = z
  .object({
    id: FilterOptions(Primitive.String),
    part: FilterOptions(Primitive.String),
    name: FilterOptions(Primitive.String),
    code_name: FilterOptions(Primitive.String),
    slug: FilterOptions(Primitive.String),
    brand: FilterOptions(Primitive.Number),
    series: FilterOptions(Primitive.Number),

    launch_date: FilterOptions(Primitive.String),
    url: FilterOptions(Primitive.String),
    image_url: FilterOptions(Primitive.String),
  })
  .partial();

export const BasicAttributes = BasicInfo.keyof();

export type BasicAttributes = z.infer<typeof BasicAttributes>;

export const BasicSummaryAttributes = BasicSummarySchema.keyof().options;

export const SummaryRowSchema = BasicSummarySchema.extend({
  /** How many matching parts belong to this group when listed with `group=true`. */
  variants: z.number().int().positive().optional(),
  /** Cheapest price in stock across matching parts when listed with `group=true`. */
  price: z.number().nullable().optional(),
});

export const BasicFilterAttributes = BasicFilterSchema.pick({
  part: true,
  brand: true,
  series: true,
}).keyof().options;

export type Summary<product extends Product.Name | undefined = undefined> =
  product extends Product.Name
    ? z.infer<typeof SummaryRowSchema> & z.infer<(typeof Product.Summary)[product]>
    : z.infer<typeof SummaryRowSchema>;

export type Filter = {
  part?: z.infer<typeof BasicFilterSchema>;
} & {
  [key in Information.Name]?: Record<string, string[] | number[]> | null;
};

/** One variant of a grouped part (e.g. a RAM kit sharing its group name). */
export const PartVariantSchema = z.object({
  id: Primitive.String,
  slug: Primitive.String,
  code_name: Primitive.String,
  latency: z.array(z.number()).nullable(),
  voltage: z.number().nullable(),
  price: z.number().nullable(),
});

export type PartVariant = z.infer<typeof PartVariantSchema>;

export const Model = createModel(BasicInfo, ["id", "name", "code_name"])
  .merge(z.object(Information.Model))
  .extend({
    variant_group: Primitive.String.nullish(),
  });

export type Model = z.infer<typeof Model>;

/** One part as the API gives it. The lists only have the names of the brand and the series. */
export type Detail = Omit<Model, "brand" | "series" | "variant_group"> & {
  brand: Reference | null;
  series: Reference | null;
  /** Set only when the part belongs to a group with 2+ parts. */
  variant_group?: string;
  /** Variants of the group (including this part), sorted by code_name; set only when 2+ parts. */
  variants?: PartVariant[];
};

export const DTO = createDTO(BasicInfo.omit({ id: true, slug: true }), ["name", "code_name"]).merge(
  z.object(Information.DTO).partial()
);

export type DTO = z.infer<typeof DTO>;

export type Infer<I extends Information.Name, A extends string = ""> = A extends ""
  ? InfoType<I>
  : AttributeType<I, A>;
