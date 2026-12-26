import type { TextsOf } from "../../translate";
import type en from "../en/retail";

const retail: TextsOf<typeof en> = {
  price: "Giá",
  unknownPrice: "Chưa rõ giá",
  loading: "Đang tải...",
  noPrice: "Chưa có giá",

  total: "Tổng tạm tính",
  totalFailed: "Không tải được giá",
  totalMissing: "Chưa tính {count} linh kiện không có cửa hàng nào còn hàng và có giá.",
  totalText: "Tính theo cửa hàng còn hàng rẻ nhất của từng linh kiện, chưa gồm phí giao hàng.",
  budget: "Ngân sách (₫)",
  budgetPlaceholder: "Ví dụ 20000000",
  overBudget: "Vượt ngân sách {price}",
  budgetLeft: "Còn lại {price}",

  prices: "Giá bán",
  pricesFailed: "Không tải được giá.",
  pricesLoading: "Đang tải giá...",
  noShop: "Chưa có cửa hàng nào có giá cho linh kiện này.",
  priceOf: "Giá ngày {date}",
  moreAtShop: "Linh kiện khác tại {shop}",
  inStock: "Còn hàng",
  outOfStock: "Hết hàng",

  history: "Lịch sử giá",
  historyText: "Giá của cửa hàng còn hàng rẻ nhất mỗi ngày.",
  down: "Giảm",
  up: "Tăng",
  change: "{change} so với {price}.",
  lowest: "Thấp nhất: {price} vào ngày {date}.",
  showTable: "Xem dạng bảng",
  from: "Từ ngày",
  fromDate: "Từ ngày {date}",
};

export default retail;
