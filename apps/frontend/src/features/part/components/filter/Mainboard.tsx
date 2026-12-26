import * as Mainboard from "@pc-builder/shared/part/product/Mainboard";

import { GenericFilterBar, FilterMapping } from "../utils/Filter";
import ScrollSelect from "./ScrollSelect";

const Components: FilterMapping<Mainboard.Filter> = {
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
  form_factor: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="form_factor"
      attribute="form_factor"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectMainboardFormFactor"
    />
  ),
  ram_form_factor: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="ram_form_factor"
      attribute="ram_form_factor"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectRAMFormFactor"
    />
  ),
  ram_interface: ({ defaultValue, product, context }) => (
    <ScrollSelect
      name="ram_interface"
      attribute="ram_interface"
      product={product}
      context={context}
      defaultValue={defaultValue as string[]}
      placeholder="selectRAMInterface"
    />
  ),
};

export default GenericFilterBar(Components, Mainboard.AttributeLabels);
