import { Products } from "../../../part";
import createMainboardSocketRule from "./createMainboardSocketRule";

const MainboardAIOSocketRule = createMainboardSocketRule(
  "Mainboard AIO Socket Compatibility Rule",
  "aio_socket",
  Products.AIO,
  "AIO"
);

export default MainboardAIOSocketRule;
