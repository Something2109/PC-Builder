import type { Messages } from "..";

import answers from "./answers";
import article from "./article";
import auth from "./auth";
import brand from "./brand";
import build from "./build";
import catalog from "./catalog";
import compare from "./compare";
import home from "./home";
import issue from "./issue";
import labels from "./labels";
import layout from "./layout";
import part from "./part";
import retail from "./retail";
import shop from "./shop";
import ui from "./ui";

/*
 * The words to keep the same everywhere:
 *   build = cấu hình              part, component = linh kiện
 *   planner = Xây dựng cấu hình   compatible = tương thích
 *   shop = cửa hàng               in stock = còn hàng, out of stock = hết hàng
 *   graphics card = card đồ họa   power supply = nguồn
 *   case = vỏ case                cooler = tản nhiệt khí, AIO = tản nhiệt nước AIO
 *   fan = quạt                    hard drive = ổ cứng HDD
 *   compare = so sánh             specifications = thông số kỹ thuật
 *   sign in = đăng nhập           sign up = đăng ký
 *   brand = hãng                  series = dòng
 *   visitor = bạn
 * CPU, GPU, RAM, SSD, mainboard, socket, chipset, TDP, PCIe... stay in English, as in the shops.
 */
const vi: Messages = {
  answers,
  article,
  auth,
  brand,
  build,
  catalog,
  compare,
  home,
  issue,
  labels,
  layout,
  part,
  retail,
  shop,
  ui,
};

export default vi;
