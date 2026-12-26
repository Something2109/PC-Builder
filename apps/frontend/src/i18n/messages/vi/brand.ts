import type { TextsOf } from "../../translate";
import type en from "../en/brand";

const brand: TextsOf<typeof en> = {
  brands: "Hãng",
  brandsText: "Chọn một hãng để xem linh kiện và những mẫu cửa hàng đang có.",
  backToBrands: "Về danh sách hãng",
  noBrands: "Chưa có hãng nào.",

  partCount: "{count} linh kiện",
  kindCount: "{count} loại",
  inStockCount: "{count} còn hàng",
  noneInStock: "chưa có mẫu còn hàng",

  brandTitle: "Linh kiện {brand}",
  brandMeta: "Linh kiện PC của {brand} theo từng loại, kèm giá những mẫu còn hàng.",
  noParts: "Chưa có linh kiện nào của {brand}.",
  kinds: "Theo loại",
  seeInStock: "{count} còn hàng",
  inStock: "Đang còn hàng",
  inStockText: "Mẫu rẻ nhất trước, tại các cửa hàng được theo dõi.",
  nothingInStock: "Hiện chưa có cửa hàng nào được theo dõi có giá cho các linh kiện này.",
  pricesFailed: "Không tải được giá.",
  series: "Dòng",
  seriesText: "Dòng còn hàng trước, rồi đến dòng có nhiều mẫu nhất.",
  allSeries: "Xem thêm {count} dòng",

  seriesTitle: "{brand} {series}",
  seriesMeta: "So sánh {count} linh kiện dòng {series} của {brand}: thông số kỹ thuật và giá.",
  backToBrand: "Về {brand}",
  all: "Tất cả",
  onlyInStock: "Còn hàng",
  kindsLabel: "Các loại linh kiện",
  stockLabel: "Linh kiện cần xem",
  filterSeries: "Lọc các linh kiện này",
  items: "sản phẩm",
  noneOfKind: "Hiện không có mẫu nào còn hàng.",
};

export default brand;
