import * as GPU from "@pc-builder/shared/part/product/GPU";
import { FrequencyUnits, MemoryUnits } from "@pc-builder/shared/Units";

import { MinMaxRangeInput, UnitMinMaxRangeInput } from "@/ui/Input";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<GPU.Filter> = {
  family: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="family"
      attribute="family"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectFamily"
    />
  ),
  base_frequency: ({ defaultValue, ...props }) => (
    <UnitMinMaxRangeInput
      Unit={FrequencyUnits}
      defaultUnit="MHz"
      step={0.01}
      min={defaultValue?.[0]}
      max={defaultValue?.[1]}
      {...props}
    />
  ),
  boost_frequency: ({ defaultValue, ...props }) => (
    <UnitMinMaxRangeInput
      Unit={FrequencyUnits}
      defaultUnit="MHz"
      step={0.01}
      min={defaultValue?.[0]}
      max={defaultValue?.[1]}
      {...props}
    />
  ),
  memory_size: ({ defaultValue, ...props }) => (
    <UnitMinMaxRangeInput
      Unit={MemoryUnits}
      defaultUnit="GB"
      step={0.01}
      min={defaultValue?.[0]}
      max={defaultValue?.[1]}
      {...props}
    />
  ),
  memory_type: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="memory_type"
      attribute="memory_type"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectMemoryType"
    />
  ),
  tdp: ({ defaultValue, ...props }) => (
    <MinMaxRangeInput min={defaultValue?.[0]} max={defaultValue?.[1]} {...props} />
  ),
};

export default GenericFilterBar(Components, GPU.AttributeLabels);
