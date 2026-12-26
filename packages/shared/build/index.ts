/* eslint-disable @typescript-eslint/no-namespace */

import ProductCompatibleRule from "./rule/product/ProductCompatibleRule";
import CPUMainboardSocketRule from "./rule/socket/CPUMainboardSocketRule";
import MainboardAIOSocketRule from "./rule/socket/MainboardAIOSocketRule";
import MainboardCPUBlockSocketRule from "./rule/socket/MainboardCPUBlockSocketRule";
import MainboardCoolerSocketRule from "./rule/socket/MainboardCoolerSocketRule";
import CaseCoolerRule from "./rule/CaseCoolerRule";
import CaseGraphicCardRule from "./rule/CaseGraphicCardRule";
import CaseMainboardRule from "./rule/CaseMainboardRule";
import CasePSURule from "./rule/CasePSURule";
import CaseRadiatorRule from "./rule/CaseRadiatorRule";
import M2SlotRule from "./rule/M2SlotRule";
import PCIeRule from "./rule/PCIeRule";
import PSUGraphicCardRule from "./rule/PSUGraphicCardRule";
import PSUPowerRule from "./rule/PSUPowerRule";
import RAMRule from "./rule/RAMRule";
import {
  BuildAttributeMapping,
  BuildFilterAttributes,
  BuildPartList,
  BuildPartSchema,
  BuildPartDetails,
  BuildValidateAttributes,
  ProductRule,
  AttributeRule,
  MultipleProducts,
} from "./utils";
import type { BuildIssue } from "./issue";
import Part, { Information } from "../part";
import { Infos, Products } from "../part";

type ProductInfoMapping = { [key in Products]?: { [info in Infos]?: string[] } };

/**
 * Add the information (and attributes) referenced by {@link rule} into {@link acc}.
 * A tuple without attribute requests every attribute of the information.
 *
 * @param skipProduct - A product whose own information should not be added.
 */
function addRuleAttributes(
  acc: ProductInfoMapping,
  rule: AttributeRule<BuildAttributeMapping>,
  skipProduct?: Products
) {
  for (const [product, info, attr] of Object.values(rule.attributes)) {
    if (product === skipProduct) continue;

    acc[product] ??= {};
    const attributes = (acc[product][info] ??= []);

    const added = attr ? [attr] : Information.Info.shape[info].keyof().options;
    for (const value of added) {
      if (!attributes.includes(value)) attributes.push(value);
    }
  }

  return acc;
}

const ProductRuleList: AttributeRule<BuildAttributeMapping>[] = [
  CPUMainboardSocketRule,
  MainboardAIOSocketRule,
  MainboardCPUBlockSocketRule,
  MainboardCoolerSocketRule,
  CaseMainboardRule,
  CasePSURule,
  CaseCoolerRule,
  CaseGraphicCardRule,
  CaseRadiatorRule,
  PCIeRule,
  RAMRule,
  M2SlotRule,
  PSUGraphicCardRule,
  PSUPowerRule,
];

/**
 * The `Build` namespace provides utilities and rules for validating PC build configurations.
 *
 * @namespace Build
 */

namespace Build {
  export const Schema = BuildPartSchema;

  export type List = BuildPartList;

  export type Details<T = Part.Model> = BuildPartDetails<T>;

  /**
   * The validation result of a build.
   */
  export type Result = {
    /**
     * Every issue found.
     * Use the helpers of `@pc-builder/shared/build/issue` to filter them by severity, category or code.
     */
    issues: BuildIssue[];
  };

  export type Rule<T extends BuildAttributeMapping> = AttributeRule<T>;

  export namespace Rule {
    export const Product = ProductCompatibleRule;

    export type Mapping = BuildAttributeMapping;

    export type Attributes<T extends Mapping> = BuildValidateAttributes<T>;

    export type Filter<T extends Mapping> = BuildFilterAttributes<T>;

    /**
     * An array of all PC build validation rules.
     * Each rule enforces compatibility between different PC components.
     */
    export const Attribute = ProductRuleList;
  }

  export namespace Product {
    /**
     * A mapping from each product type to the list of validation rules that apply to it.
     *
     * @example
     * ProductRules[Products.Mainboard] = [
     *   CaseMainboardRule,
     *   CPUSocketRule,
     *   PCIeRule,...
     * ]
     */
    export const Rule = ProductRuleList.reduce(
      (acc, rule) => {
        for (const v of Object.values(rule.attributes)) {
          const [product] = v;

          acc[product] ??= [];
          acc[product].push(rule);
        }

        return acc;
      },
      {} as { [key in Products]?: AttributeRule<BuildAttributeMapping>[] }
    );

    /**
     * A mapping of each product type to the information filters
     * of relevant products required for validation.
     * For each product, it maps to an object describing
     * the information (by `Infos`) and attributes of relevant products
     * that are relevant for filtering.
     * This is used to filter the product list based on the selected build
     * and prevent unnecessary information be queried.
     */
    export const ValidateAttributes = ProductRuleList.reduce<ProductInfoMapping>(
      (acc, rule) => addRuleAttributes(acc, rule),
      // Start from the info required by the product requirement rule.
      Object.fromEntries(
        Object.entries(ProductCompatibleRule.attributes ?? {}).map(([product, infos]) => [
          product,
          Object.fromEntries(Object.entries(infos).map(([info, attrs]) => [info, [...attrs]])),
        ])
      )
    );

    /**
     * A mapping of each product type to the information filters
     * of relevant products required for validation.
     * For each product, it maps to an object describing
     * the information (by `Infos`) and attributes of relevant products
     * that are relevant for filtering.
     * This is used to filter the product list based on the selected build
     * and prevent unnecessary information be queried.
     *
     * @example
     * ProductFilterAttributes[Products.CPU] = {
     *   // Mainboard has the socket attribute in main spec info that are relevant for filtering CPU.
     *   [Products.MAIN]: { [Infos.MAIN_SPEC]: ['socket'] },
     *   // CPU block has the socket attribute in cpu block socket info that are relevant for filtering CPU.
     *   [Products.CPU_BLOCK]: { [Infos.CPU_BLOCK_SOCKET]: ['socket'] },
     * }
     */
    export const RelevantFilterAttributes = Object.fromEntries(
      Object.entries(Rule).map(([key, rules]) => {
        const product = key as Products;
        // The parts already chosen take slots from the next one of the same product (RAM, SSD).
        const skipProduct = MultipleProducts.has(product) ? undefined : product;

        return [
          product,
          rules.reduce<ProductInfoMapping>(
            (acc, rule) => addRuleAttributes(acc, rule, skipProduct),
            {}
          ),
        ];
      })
    ) as { [key in Products]?: ProductInfoMapping };
  }
}

export default Build;
