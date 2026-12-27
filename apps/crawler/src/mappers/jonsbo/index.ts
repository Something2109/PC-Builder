import { BrandMapper } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";

const Mapper: BrandMapper = {
  brand: "Jonsbo",
  sources: [Case, Cooler, AIO, Fan],
};

export default Mapper;
