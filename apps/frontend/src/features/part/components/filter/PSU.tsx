import * as PSU from "@pc-builder/shared/part/product/PSU";

import { MinMaxRangeInput } from "@/ui/Input";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<PSU.Filter> = {
  form_factor: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="form_factor"
      attribute="form_factor"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectPSUFormFactor"
    />
  ),
  wattage: ({ value: _, defaultValue, ...props }) => (
    <MinMaxRangeInput min={defaultValue?.[0]} max={defaultValue?.[1]} {...props} />
  ),
  efficiency: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="efficiency"
      attribute="efficiency"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectEfficiencyRating"
    />
  ),
  modular: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="modular"
      attribute="modular"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectModularity"
    />
  ),
};

export default GenericFilterBar(Components, PSU.AttributeLabels);
