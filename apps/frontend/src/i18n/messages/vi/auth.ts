import type { TextsOf } from "../../translate";
import type en from "../en/auth";

const auth: TextsOf<typeof en> = {
  logInTitle: "Chào mừng bạn trở lại",
  logInText: "Đăng nhập để lưu cấu hình PC và xem lại bất cứ lúc nào.",
  logIn: "Đăng nhập",
  loggingIn: "Đang đăng nhập...",
  noAccount: "Bạn chưa có tài khoản?",
  createOne: "Đăng ký ngay",

  signUpTitle: "Tạo tài khoản",
  signUpText: "Lưu các cấu hình PC của bạn và chia sẻ bằng một đường link.",
  signUp: "Đăng ký",
  signingUp: "Đang tạo tài khoản...",
  hasAccount: "Bạn đã có tài khoản?",
  signUpMeta: "Đăng ký tài khoản",

  username: "Tên đăng nhập",
  password: "Mật khẩu",
  confirmPassword: "Nhập lại mật khẩu",
  enterUsername: "Nhập tên đăng nhập",
  enterPassword: "Nhập mật khẩu",
  enterPasswordAgain: "Nhập lại mật khẩu một lần nữa",
  showPassword: "Hiện mật khẩu",
  hidePassword: "Ẩn mật khẩu",

  account: "Tài khoản",
  accountText: "Đổi mật khẩu đăng nhập của bạn.",
  changePassword: "Đổi mật khẩu",
  changePasswordText: "Các thiết bị khác sẽ bị đăng xuất, có thể mất đến 30 phút.",
  passwordChanged: "Đã đổi mật khẩu.",
  changingPassword: "Đang đổi mật khẩu...",
  currentPassword: "Mật khẩu hiện tại",
  newPassword: "Mật khẩu mới",
  confirmNewPassword: "Nhập lại mật khẩu mới",

  notAuthorized: "Bạn không có quyền xem trang này",
  refreshing: "Đang đăng nhập",
  refreshFailed: "Đăng nhập không thành công",
};

export default auth;
