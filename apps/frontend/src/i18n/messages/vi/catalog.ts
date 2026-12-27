import type { TextsOf } from "../../translate";
import type en from "../en/catalog";

const catalog: TextsOf<typeof en> = {
  directory: "Danh mục linh kiện",
  directoryMeta: "Xem linh kiện PC theo từng loại, kèm thông số kỹ thuật đầy đủ.",
  directoryText: "{total} linh kiện thuộc {categories} loại.",
  seeAll: "Xem tất cả",
  backToDirectory: "Về danh mục linh kiện",

  list: "Danh sách {product}",
  listMeta: "So sánh các mẫu {product} theo thông số và thêm vào cấu hình PC của bạn.",
  listText: "Xem thông số kỹ thuật của tất cả các mẫu {product}.",
  filters: "Bộ lọc",
  showing: "Có {count} sản phẩm",
  items: "sản phẩm",
  backToList: "Về danh sách {product}",

  pageNotFound: "Không tìm thấy trang",
  partNotFound: "Không tìm thấy linh kiện",
  partNotFoundText:
    "Địa chỉ này không ứng với linh kiện nào. Hãy tìm theo tên, hoặc chọn một loại linh kiện ở trên.",
  partMeta:
    "Thông số kỹ thuật của {product} {name}. Kiểm tra xem có hợp với cấu hình của bạn không.",
  specifications: "Thông số kỹ thuật chi tiết",

  search: "Tìm kiếm",
  resultsFor: "Kết quả cho “{search}”",
  resultCount: "{count} kết quả",
  results: "kết quả",
  brandPage: "Hãng",
  seriesPage: "Dòng của {brand}",
  shopPage: "Cửa hàng",
  noMatch: "Không có linh kiện nào khớp với “{search}”",
  noMatchEmpty: "Không tìm thấy linh kiện nào",
  tipSpelling: "Kiểm tra lại chính tả, hoặc dùng ít từ hơn.",
  tipModel: "Chỉ nhập tên mẫu, ví dụ “5600X” hoặc “B550”.",
  tipCategory: "Hoặc chọn một loại linh kiện rồi lọc theo hãng, socket...",

  articles: "Bài viết",
  articleCount: "{count} bài viết",
  allArticles: "Tất cả bài viết",
  articlesFor: "Bài viết cho “{search}”",
  articlesAbout: "Bài viết về {product}",
  noArticle: "Không có bài viết nào khớp với “{search}”",
  noArticleText: "Kiểm tra lại chính tả, hoặc dùng ít từ hơn.",

  brand: "Hãng: {brand}",
  details: "Chi tiết",

  compare: "So sánh {products}",
  addAnother: "+ Thêm linh kiện",
  leftOut: "Đã bỏ qua vì không tìm thấy {product} nào ở địa chỉ này: {parts}",
  tooMany: "Chỉ so sánh {max} linh kiện đầu tiên.",
  nothingToCompare: "Chưa có gì để so sánh",
  nothingToCompareText: "Đánh dấu từ {min} đến {max} linh kiện trong danh sách, rồi bấm So sánh.",
  oneMore: "Cần thêm một linh kiện nữa",
  oneMoreText: "Mới chỉ có {name}. Hãy đánh dấu thêm một linh kiện trong danh sách để so sánh.",
  chooseParts: "Chọn linh kiện",
};

export default catalog;
