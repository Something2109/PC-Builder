import * as Accessory from "@pc-builder/shared/part/product/Accessory";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<Accessory.Filter> = {
  type: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="type"
      attribute="type"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectAccessoryType"
    />
  ),
};

export default GenericFilterBar(Components, Accessory.AttributeLabels);
