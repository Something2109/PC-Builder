/* eslint-disable @typescript-eslint/no-namespace */

import Part, { Information } from "../part";
import { Primitive } from "../interface";
import { Infos, Products } from "../part";
import { z } from "zod";

import { IssueDraft, issue } from "./issue/code";

namespace Info {
  export type Tuple<P extends Products, I extends Infos> = [P, I] | readonly [P, I];

  export type Validate<I extends Infos> = Part.Infer.InfoType<I>;

  export type Filter<I extends Infos> = {
    [key in keyof Information.Info[I]]?: string[] | number[];
  };
}

namespace Attribute {
  export type Tuple<P extends Products, I extends Infos, A extends string> =
    [P, I, A] | readonly [P, I, A];

  export type Validate<I extends Infos, A extends string> = Part.Infer.AttributeType<I, A>;

  export type Filter = string[] | number[];
}

const BuildPartSchema = z
  .object({
    [Products.CPU]: Primitive.String,
    [Products.GPU]: z.undefined(),
    [Products.GRAPHIC_CARD]: z.array(Primitive.String),
    [Products.MAIN]: Primitive.String,
    [Products.RAM]: z.array(Primitive.String),
    [Products.SSD]: z.array(Primitive.String),
    [Products.HDD]: z.array(Primitive.String),
    [Products.PSU]: Primitive.String,
    [Products.CASE]: Primitive.String,
    [Products.COOLER]: Primitive.String,
    [Products.AIO]: Primitive.String,
    [Products.FAN]: z.array(Primitive.String),
    [Products.CPU_BLOCK]: Primitive.String,
    [Products.PUMP]: Primitive.String,
    [Products.RADIATOR]: Primitive.String,
    [Products.ACCESSORY]: z.array(Primitive.String),
  })
  .partial();

type BuildPartList = z.infer<typeof BuildPartSchema>;

type BuildPartDetails<T = Part.Model> = {
  [key in keyof Required<BuildPartList>]?: Required<BuildPartList>[key] extends string[]
    ? T[]
    : Required<BuildPartList>[key] extends string
      ? T
      : never;
};

type BuildListInferValue<P extends Products, V> = Required<BuildPartList>[P] extends string[]
  ? V[]
  : V;

type BuildAttributeMapping = {
  [key in string]: Info.Tuple<Products, Infos> | Attribute.Tuple<Products, Infos, string>;
};

type BuildValidateAttributes<T extends BuildAttributeMapping> = {
  -readonly [key in keyof T]: T[key] extends Info.Tuple<infer P, infer I>
    ? BuildListInferValue<P, Info.Validate<I>>
    : T[key] extends Attribute.Tuple<infer P, infer I, infer A>
      ? BuildListInferValue<P, Attribute.Validate<I, A>>
      : undefined;
};

type BuildFilterAttributes<T extends BuildAttributeMapping> = {
  -readonly [key in keyof T]?: T[key] extends Info.Tuple<Products, infer I>
    ? Info.Filter<I>
    : T[key] extends Attribute.Tuple<Products, Infos, string>
      ? Attribute.Filter
      : undefined;
};

interface ProductRule {
  name: string;

  /**
   * Extra information (per product) that the rule needs fetched to validate.
   */
  attributes?: { [key in Products]?: { [info in Infos]?: string[] } };

  /**
   * @returns The issues of the build, targeting products. Empty when there is none.
   */
  validate(build: BuildPartDetails): IssueDraft[];
}

interface AttributeRule<T extends BuildAttributeMapping> {
  name: string;

  attributes: T;

  /**
   * @returns The issues found, targeting the rule's attributes (keys of {@link attributes}).
   * Empty when the parts are compatible.
   */
  validate(build: Readonly<BuildValidateAttributes<T>>): IssueDraft[];

  filter(build: Readonly<BuildValidateAttributes<T>>): BuildFilterAttributes<T>;
}

/**
 * The products that can have several parts in a build (e.g. RAM).
 */
const MultipleProducts: ReadonlySet<Products> = new Set(
  (Object.entries(BuildPartSchema.shape) as [Products, z.ZodType][])
    .filter(([, schema]) => (schema as { unwrap?: () => unknown }).unwrap?.() instanceof z.ZodArray)
    .map(([product]) => product)
);

const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

/**
 * Create a `SPEC_MISSING` issue for every given attribute that has no value
 * (for a product with several parts, one issue per part without the value).
 *
 * @param attributes - The rule attribute mapping.
 * @param build - The values passed to the rule.
 * @param keys - The attributes to check.
 */
function missingSpecs<T extends BuildAttributeMapping>(
  attributes: T,
  build: Readonly<BuildValidateAttributes<T>>,
  keys: readonly (keyof T & string)[]
): IssueDraft<keyof T & string>[] {
  const drafts: IssueDraft<keyof T & string>[] = [];

  for (const key of keys) {
    const [product, info, attribute] = attributes[key] as readonly [Products, Infos, string?];
    const params = { product, info, attribute };
    const value = (build as Record<string, unknown>)[key];

    if (MultipleProducts.has(product) && Array.isArray(value) && value.length > 0) {
      value.forEach((item, index) => {
        if (isEmptyValue(item))
          drafts.push(issue("SPEC_MISSING", params, { attribute: key, index }));
      });
    } else if (isEmptyValue(value)) {
      drafts.push(issue("SPEC_MISSING", params, { attribute: key }));
    }
  }

  return drafts;
}

export type {
  ProductRule,
  AttributeRule,
  BuildPartList,
  BuildPartDetails,
  BuildAttributeMapping,
  BuildValidateAttributes,
  BuildFilterAttributes,
};

export { BuildPartSchema, MultipleProducts, missingSpecs };
