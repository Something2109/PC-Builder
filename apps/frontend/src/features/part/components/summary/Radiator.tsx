import * as Radiator from "@pc-builder/shared/part/product/Radiator";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Radiator.Summary> = {
  form_factor: ({ value }) => value,
  material: ({ value }) => value,
};

const Classes: Partial<Record<keyof Radiator.Summary, string>> = {
  form_factor: "",
  material: "",
};

export default GenericSummaryCells(
  Components,
  Radiator.AttributeLabels,
  Radiator.Summary.keyof().options,
  Classes
);
