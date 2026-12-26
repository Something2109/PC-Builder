import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { LOCALE_COOKIE } from "@/i18n/locale";
import { messagesOf } from "@/i18n/messages";
import { NotFoundPanel } from "@/ui/Feedback/NotFoundPanel";

import { LanguageSwitch } from "./LanguageSwitch";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/layout/SearchBar", () => ({ SearchBar: () => null }));

afterEach(() => {
  document.cookie = `${LOCALE_COOKIE}=; max-age=0`;
  refresh.mockClear();
});

it("changes to Vietnamese and remembers it, on the same page", async () => {
  render(<LanguageSwitch />);

  await userEvent.click(screen.getByRole("button", { name: /Tiếng Việt/ }));

  expect(document.cookie).toBe(`${LOCALE_COOKIE}=vi`);
  expect(refresh).toHaveBeenCalledOnce();
});

it("offers English in the Vietnamese interface", () => {
  render(
    <I18nProvider locale="vi" messages={messagesOf("vi")}>
      <LanguageSwitch />
      <NotFoundPanel />
    </I18nProvider>
  );

  expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("lang", "en");
  expect(screen.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Về trang chủ" })).toHaveAttribute("href", "/");
});
