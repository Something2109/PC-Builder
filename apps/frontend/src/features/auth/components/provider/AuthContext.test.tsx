import { JwtPayload, Roles } from "@pc-builder/shared/user";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it, vi } from "vitest";

import { AuthContext, AuthRole, AuthWrapper } from "./AuthContext";

const router = { replace: vi.fn() };
const redirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (href: string) => redirect(href),
  usePathname: () => "/build/saved",
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/axios", () => ({ default: { get: async () => ({ data: { user: null } }) } }));

describe("AuthRole", () => {
  it("leaves the page after the log out, never while rendering", async () => {
    let logout = () => {};
    function LogOut() {
      const context = useContext(AuthContext);
      logout = () => context?.setUser(null);
      return null;
    }
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthWrapper user={{ id: "u", username: "user", role: Roles.USER } as JwtPayload}>
          <LogOut />
          <AuthRole roles={[Roles.USER]}>secret</AuthRole>
        </AuthWrapper>
      </QueryClientProvider>
    );
    expect(screen.getByText("secret")).toBeInTheDocument();

    act(() => logout());

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/auth/login?redirect=%2Fbuild%2Fsaved")
    );
    expect(redirect).not.toHaveBeenCalled();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });
});
