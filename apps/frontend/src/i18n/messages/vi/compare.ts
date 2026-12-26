import type { TextsOf } from "../../translate";
import type en from "../en/compare";

const compare: TextsOf<typeof en> = {
  chosenParts: "Linh kiện cần so sánh",
  chosen: "Đã chọn {count}/{max}",
  oneMore: "chọn thêm một linh kiện để so sánh",
  removeName: "Bỏ {name} khỏi bảng so sánh",
  remove: "Bỏ",
  clear: "Bỏ chọn",
  compare: "So sánh",
  compareName: "So sánh {name}",
  atMost: "Bạn chỉ so sánh được tối đa {max} linh kiện",

  add: "Thêm vào so sánh",
  removeFromCompare: "Bỏ khỏi so sánh",
  full: "Đã đủ {max} linh kiện để so sánh",

  loading: "Đang tải linh kiện",
  failed: "Hiện chưa so sánh được các linh kiện...",
  comparison: "Bảng so sánh",
  caption: "Thông số của các linh kiện, đặt cạnh nhau",
  onlyDifferences: "Chỉ hiện điểm khác nhau",
  part: "Linh kiện",
  cheapest: "Giá tốt nhất (còn hàng)",
  differs: "Khác nhau",
  notKnown: "Chưa đủ dữ liệu",
  nothingKnown: "Chưa có thông số nào của các linh kiện này.",
  allSame: "Mọi thông số đã biết của các linh kiện này đều giống nhau.",

  general: "Thông tin chung",
  noData: "Chưa có dữ liệu",
  notListed: "Không ghi",
  listed: "Có",
  yes: "Có",
  no: "Không",
};

export default compare;
