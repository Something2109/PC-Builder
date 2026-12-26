import type { TextsOf } from "../../translate";
import type en from "../en/ui";

const ui: TextsOf<typeof en> = {
  somethingWrong: "Đã có lỗi xảy ra!",
  tryAgain: "Thử lại",
  errorLogo: "biểu tượng lỗi",

  notFoundTitle: "Không tìm thấy trang",
  notFoundText: "Có thể địa chỉ bị gõ sai, hoặc trang đã được chuyển đi.",
  browseParts: "Xem tất cả linh kiện",
  goHome: "Về trang chủ",

  hardwareDetails: "Chi tiết linh kiện",
  closeModal: "Đóng cửa sổ",
  close: "Đóng",
  add: "Thêm",
  removeFilter: "Bỏ bộ lọc",
  unitChange: "Đổi đơn vị",

  select: "Chọn...",
  none: "Không chọn",
  clearAll: "Bỏ chọn tất cả",
  clearSelection: "Xóa lựa chọn",
  noOptions: "Không có lựa chọn phù hợp",
  addCustom: "+ Thêm: “{value}”",

  loadingData: "Đang tải dữ liệu...",
  noRecords: "Không có dữ liệu.",
  pageStatus: "Trang {page}/{pages} (tổng {total} {entries})",
  show: "Hiện",
  entries: "mục",
  pages: "Phân trang",
  previousPage: "Trang trước",
  previous: "Trước",
  page: "Trang {page}",
  nextPage: "Trang sau",
  next: "Sau",
};

export default ui;
