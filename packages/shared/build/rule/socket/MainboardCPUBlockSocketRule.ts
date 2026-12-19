import { Products } from "../../../part";
import createMainboardSocketRule from "./createMainboardSocketRule";

const MainboardCPUBlockSocketRule = createMainboardSocketRule(
  "Mainboard CPU Block Socket Compatibility Rule",
  "cpu_block_socket",
  Products.CPU_BLOCK,
  "CPU block"
);

export default MainboardCPUBlockSocketRule;
