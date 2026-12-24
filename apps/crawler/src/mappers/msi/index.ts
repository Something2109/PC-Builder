import { BrandMapper } from "../core/types";
import aio from "./aio";
import chassis from "./case";
import graphicCard from "./graphic-card";
import mainboard from "./mainboard";
import psu from "./psu";
import ssd from "./ssd";

const Mapper: BrandMapper = {
  brand: "MSI",
  sources: [aio, chassis, graphicCard, mainboard, psu, ssd],
};

export default Mapper;
