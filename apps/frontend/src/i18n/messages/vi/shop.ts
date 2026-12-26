import type { TextsOf } from "../../translate";
import type en from "../en/shop";

const shop: TextsOf<typeof en> = {
  shops: "Cửa hàng",
  shopsText: "Các cửa hàng được theo dõi và những linh kiện đang còn hàng.",
  backToShops: "Về danh sách cửa hàng",

  partCount: "{count} linh kiện còn hàng",
  readOn: "Giá mới nhất ngày {date}",
  noPrices: "Chưa có giá gần đây của cửa hàng này.",

  shopTitle: "Linh kiện PC tại {shop}",
  shopMeta: "Linh kiện PC còn hàng tại {shop}, kèm giá và những mẫu đang rẻ nhất.",
  visit: "Đến {site}",
  honest:
    "{shop} còn bán nhiều hơn danh sách này: ở đây chỉ có những sản phẩm khớp chắc chắn với danh mục. Bạn nên xem lại giá tại cửa hàng trước khi mua.",
  empty:
    "Chưa có giá gần đây của {shop} nên danh sách đang trống. Có thể cửa hàng vẫn có linh kiện bạn cần.",

  kindsLabel: "Các loại linh kiện",
  all: "Tất cả",
  items: "linh kiện",
  priceOf: "giá ngày {date}",
  cheapestOf: "Rẻ nhất trong {count} cửa hàng",
  soldBy: "Có tại {count} cửa hàng",
};

export default shop;
