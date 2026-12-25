import * as AIO from "@pc-builder/shared/part/product/AIO";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<AIO.Summary> = {
  form_factor: ({ value }) => value,
  socket: ({ value }) => value?.join(", "),
  cpu_plate: ({ value }) => value,
};

const Classes: Partial<Record<keyof AIO.Summary, string>> = {
  form_factor: "",
  socket: "",
  cpu_plate: "",
};

export default GenericSummaryCells(
  Components,
  AIO.AttributeLabels,
  AIO.Summary.keyof().options,
  Classes
);
