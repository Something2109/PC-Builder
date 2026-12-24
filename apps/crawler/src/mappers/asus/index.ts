import { BrandMapper } from "../core/types";
import aio from "./aio";
import pcCase from "./case";
import graphicCards from "./graphic-card";
import mainboards from "./mainboard";
import psu from "./psu";

const Mapper: BrandMapper = {
  brand: "ASUS",
  sources: [...mainboards, ...graphicCards, ...aio, psu, pcCase],
};

export default Mapper;
