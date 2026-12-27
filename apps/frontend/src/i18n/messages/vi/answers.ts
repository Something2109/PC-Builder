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

  // packages/shared/user
  "Username must be at least {n} characters long.": "Tên đăng nhập phải có ít nhất {n} ký tự.",
  "Username must be at most {n} characters long.": "Tên đăng nhập chỉ được dài tối đa {n} ký tự.",
  "Username cannot have spaces.": "Tên đăng nhập không được có dấu cách.",
  "Password must be at least {n} characters long.": "Mật khẩu phải có ít nhất {n} ký tự.",
  "Password is too long.": "Mật khẩu quá dài.",
  "Enter your current password.": "Bạn chưa nhập mật khẩu hiện tại.",

  // apps/backend/src/user
  "No username match {name}": "Không có tài khoản nào tên là {name}",
  "Password not match": "Mật khẩu không đúng",
  "The current password is wrong.": "Mật khẩu hiện tại không đúng.",
  "The new password must be different from the current one.":
    "Mật khẩu mới phải khác mật khẩu hiện tại.",

  // features/auth, next to the answers above
  "The passwords are not the same.": "Hai mật khẩu không giống nhau.",
  "Cannot connect to server.": "Không kết nối được với máy chủ.",
  "Too many attempts. Please wait a minute and try again.":
    "Bạn đã thử quá nhiều lần. Hãy đợi một phút rồi thử lại.",
  "This username is already taken.": "Tên đăng nhập này đã có người dùng.",
  "Could not log in. Please try again.": "Không đăng nhập được. Bạn thử lại nhé.",
  "Could not create the account. Please try again.": "Không tạo được tài khoản. Bạn thử lại nhé.",
  "Could not change the password. Please try again.": "Không đổi được mật khẩu. Bạn thử lại nhé.",
  "Could not save the name. Please try again.": "Không lưu được tên. Bạn thử lại nhé.",

  // apps/backend/src/utils and auth
  "You must log in to do this action!": "Bạn cần đăng nhập để làm việc này.",
  "You are not authorized to do this action!": "Bạn không có quyền làm việc này.",
};

export default answers;
