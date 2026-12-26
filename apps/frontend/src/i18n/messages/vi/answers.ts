const answers: Readonly<Record<string, string>> = {
  // packages/shared/build/saved.ts
  "Enter a name.": "Bạn chưa nhập tên.",
  "The name is too long.": "Tên quá dài.",
  "The build has an invalid part.": "Cấu hình có linh kiện không hợp lệ.",
  "The build has no part.": "Cấu hình chưa có linh kiện nào.",
  "The build has too many parts.": "Cấu hình có quá nhiều linh kiện.",

  // apps/backend/src/saved-build
  "The build is not found.": "Không tìm thấy cấu hình này.",
  "You can keep {n} builds. Delete one to save another.":
    "Bạn chỉ lưu được {n} cấu hình. Hãy xóa bớt để lưu cấu hình khác.",

  // apps/backend/src/utils and auth
  "You must log in to do this action!": "Bạn cần đăng nhập để làm việc này.",
  "You are not authorized to do this action!": "Bạn không có quyền làm việc này.",
};

export default answers;
