import type { TextsOf } from "../../translate";
import type en from "../en/article";

const article: TextsOf<typeof en> = {
  title: "Giới thiệu & Hướng dẫn",
  text: "Hướng dẫn build PC, đánh giá linh kiện và kinh nghiệm thực tế.",
  none: "Chưa có bài viết nào",
  noneText: "Bài viết mới sẽ hiện ở đây khi được đăng.",

  introduction: "Giới thiệu",
  guide: "Hướng dẫn",
  topicText: "Các bài viết trong mục {topic}.",
  noneInTopic: "Mục này chưa có bài viết nào",
  comeBack: "Bạn quay lại sau nhé.",
  productTopic: "{topic} về {product}",
  productTopicText: "Các bài viết về cách lắp đặt, thiết lập và tối ưu {product}.",
  noneForProduct: "Mục {topic} chưa có bài viết nào về {product}.",
  failed: "Hiện chưa tải được bài viết nào...",

  cover: "Ảnh bìa bài viết",
  image: "Ảnh trong bài viết",
  empty: "Bài viết này chưa có nội dung.",
  details: "Thông tin bài viết",
  author: "Tác giả",
  publishedOn: "Ngày đăng",
  readTime: "Thời gian đọc",
  minutes: "~{minutes} phút",
  views: "Lượt xem",
  status: "Trạng thái",
  published: "Đã đăng",
  contents: "Mục lục",
  related: "Bài viết liên quan",
  articles: "bài viết",
  tags: "Thẻ",

  // Bộ lọc
  filterTopic: "Chủ đề",
  filterTag: "Thẻ",
  filterTopicPlaceholder: "Tất cả chủ đề",
  filterTagPlaceholder: "Tất cả thẻ",
  clearFilters: "Xóa bộ lọc",
  removeFilter: "Xóa {value}",
  loadingTags: "Đang tải thẻ...",
  tagsLoadError: "Không tải được danh sách thẻ",
  noTags: "Chưa có thẻ nào",
  noMatch: "Không có bài viết nào khớp bộ lọc",
  noMatchText: "Thử bỏ bớt bộ lọc hoặc xem tất cả bài viết.",
};

export default article;
