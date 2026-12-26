import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { clientMessagesOf } from "@/i18n/messages";

import { ChangePasswordForm } from "./ChangePasswordForm";
import { CredentialsForm } from "./CredentialsForm";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ username: "some-user" }) }));

const show = (children: ReactNode) =>
  render(
    <I18nProvider locale="vi" messages={clientMessagesOf("vi")}>
      {children}
    </I18nProvider>
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  post.mockReset();
});

describe("the forms of the account in Vietnamese", () => {
  it("explains what a shared schema refuses", () => {
    show(<CredentialsForm mode="signup" />);

    type("Tên đăng nhập", "short");
    expect(screen.getByText("Tên đăng nhập phải có ít nhất 8 ký tự.")).toBeInTheDocument();
  });

  it("explains what the backend refuses", async () => {
    post.mockRejectedValue({
      response: { status: 404, data: { username: "No username match some-user" } },
    });
    show(<CredentialsForm mode="login" />);

    type("Tên đăng nhập", "some-user");
    type("Mật khẩu", "long enough");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() =>
      expect(screen.getByText("Không có tài khoản nào tên là some-user")).toBeInTheDocument()
    );
  });

  it("compares the two new passwords", () => {
    show(<ChangePasswordForm />);

    type("Mật khẩu mới", "long enough");
    type("Nhập lại mật khẩu mới", "another one");
    expect(screen.getByText("Hai mật khẩu không giống nhau.")).toBeInTheDocument();
  });
});
