import { BrandMapper } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Fan from "./fan";
import PSU from "./psu";

const Mapper: BrandMapper = {
  brand: "Lian Li",
  sources: [Case, Fan, AIO, PSU],
};

export default Mapper;
