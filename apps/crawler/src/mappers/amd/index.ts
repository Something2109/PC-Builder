import { BrandMapper, MapperSource } from "../core/types";
import CPU from "./cpu";
import GPU from "./gpu";

/** The Instinct cards are only in the original table. */
const Accelerator: MapperSource = { ...GPU, file: "raw/amd/Accelerator Specifications.csv" };

const Mapper: BrandMapper = {
  brand: "AMD",
  sources: [CPU, GPU, Accelerator],
};

export default Mapper;
