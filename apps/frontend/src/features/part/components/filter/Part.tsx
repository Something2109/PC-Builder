import Part from "@pc-builder/shared/part";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<{
  brand: { id: number; name: string }[];
  series: { id: number; name: string }[];
}> = {
  brand: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="brand"
      attribute="brand"
      product={product}
      context={context}
      defaultValue={defaultValue as unknown as string[]}
      placeholder="selectBrand"
    />
  ),
  series: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="series"
      attribute="series"
      product={product}
      context={context}
      defaultValue={defaultValue as unknown as string[]}
      placeholder="selectSeries"
    />
  ),
};

export default GenericFilterBar(Components, Part.Label);
