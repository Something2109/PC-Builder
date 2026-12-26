import * as CPUBlock from "@pc-builder/shared/part/product/CPUBlock";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<CPUBlock.Filter> = {
  socket: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="socket"
      attribute="socket"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectSocket"
    />
  ),
  plate: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="plate"
      attribute="plate"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectPlateMaterial"
    />
  ),
};

export default GenericFilterBar(Components, CPUBlock.AttributeLabels);
