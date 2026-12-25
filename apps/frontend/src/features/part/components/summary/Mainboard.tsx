import * as Mainboard from "@pc-builder/shared/part/product/Mainboard";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Mainboard.Summary> = {
  form_factor: ({ value }) => value,
  socket: ({ value }) => value,
  ram_form_factor: ({ value }) => value,
  ram_interface: ({ value }) => value,
};

const Classes: Partial<Record<keyof Mainboard.Summary, string>> = {
  form_factor: "",
  socket: "",
  ram_form_factor: "",
  ram_interface: "",
};

export default GenericSummaryCells(
  Components,
  Mainboard.AttributeLabels,
  Mainboard.Summary.keyof().options,
  Classes
);
