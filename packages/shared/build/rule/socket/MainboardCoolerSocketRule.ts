import { Products } from "../../../part";
import createMainboardSocketRule from "./createMainboardSocketRule";

const MainboardCoolerSocketRule = createMainboardSocketRule(
  "Mainboard Cooler Socket Compatibility Rule",
  "cooler_socket",
  Products.COOLER,
  "cooler"
);

export default MainboardCoolerSocketRule;
