import { Name as Products } from "../../../part/product";
import { Name as Infos } from "../../../part/info";
import { IssueDraft, issue } from "../../issue/code";
import { BuildPartDetails, ProductRule } from "../../utils";

const isEmpty = (value: unknown) => !value || (Array.isArray(value) && value.length === 0);

const ProductCompatibleRule: ProductRule = {
  name: "Product Requirement Rule",

  attributes: {
    [Products.CPU]: { [Infos.GPU_SPEC]: ["family"] },
  },

  validate(build: BuildPartDetails) {
    const issues: IssueDraft[] = [];

    for (const product of [
      Products.CPU,
      Products.MAIN,
      Products.RAM,
      Products.PSU,
      Products.CASE,
    ]) {
      if (isEmpty(build[product])) issues.push(issue("PART_REQUIRED", { product }, { product }));
    }

    if (isEmpty(build.ssd) && isEmpty(build.hdd)) {
      issues.push(
        issue("STORAGE_REQUIRED", {}, { product: Products.SSD }, { product: Products.HDD })
      );
    }

    // A build without a graphic card needs a CPU with integrated graphics.
    if (build.cpu && isEmpty(build.graphic_card) && !build.cpu[Infos.GPU_SPEC]) {
      issues.push(
        issue(
          "GRAPHIC_CARD_REQUIRED",
          {},
          { product: Products.GRAPHIC_CARD },
          { product: Products.CPU }
        )
      );
    }

    const coolers = [Products.COOLER, Products.AIO, Products.CPU_BLOCK] as const;
    const coolerTargets = coolers.map((product) => ({ product }));
    const coolerCount = coolers.filter((product) => !isEmpty(build[product])).length;

    if (coolerCount === 0) issues.push(issue("COOLER_REQUIRED", {}, ...coolerTargets));
    if (coolerCount > 1) issues.push(issue("COOLER_MULTIPLE", {}, ...coolerTargets));

    // A custom loop needs a radiator, a pump and a CPU block.
    const loop = [Products.RADIATOR, Products.PUMP, Products.CPU_BLOCK] as const;
    if (loop.some((product) => !isEmpty(build[product]))) {
      for (const product of loop) {
        if (isEmpty(build[product]))
          issues.push(issue("CUSTOM_LOOP_PART_REQUIRED", { product }, { product }));
      }
    }

    return issues;
  },
};

export default ProductCompatibleRule;
