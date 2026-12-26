import * as Radiator from "@pc-builder/shared/part/product/Radiator";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<Radiator.Filter> = {
  form_factor: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="form_factor"
      attribute="form_factor"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectRadiatorFormFactor"
    />
  ),
  material: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="material"
      attribute="material"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectMaterial"
    />
  ),
};

export default GenericFilterBar(Components, Radiator.AttributeLabels);
