import { BrandMapper } from "../core/types";
import RAM from "./ram";
import SSD from "./ssd";

const Mapper: BrandMapper = {
  brand: "Kingston",
  sources: [RAM, SSD],
};

export default Mapper;
