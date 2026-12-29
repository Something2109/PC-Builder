import { JwtPayload, Roles } from "@pc-builder/shared/user";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "./provider/AuthContext";
import { UserPanel } from "./UserPanel";

const navigation = vi.hoisted(() => ({
  pathname: "/part/cpu",
  search: new URLSearchParams(),
  push: vi.fn(),
}));
const post = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.search,
  useRouter: () => ({ push: navigation.push }),
}));
vi.mock("@/lib/axios", () => ({ default: { post } }));

const alice: JwtPayload = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice_builder",
  role: Roles.USER,
};

function show(user: JwtPayload | null, onNavigate?: () => void) {
  const setUser = vi.fn();
  render(
    <AuthContext.Provider value={{ user, setUser, refresh: vi.fn(), loading: false }}>
      <UserPanel onNavigate={onNavigate} />
    </AuthContext.Provider>
  );
  return { setUser };
}

beforeEach(() => {
  navigation.pathname = "/part/cpu";
  navigation.search = new URLSearchParams();
  navigation.push.mockReset();
  post.mockReset();
});

describe("UserPanel", () => {
  it.each(["/auth/login", "/auth/signup"])("renders nothing on %s", (path) => {
    navigation.pathname = path;
    const { container } = render(
      <AuthContext.Provider
        value={{ user: null, setUser: vi.fn(), refresh: vi.fn(), loading: false }}
      >
        <UserPanel />
      </AuthContext.Provider>
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("links to login with the current page and filters when signed out", async () => {
    navigation.pathname = "/part/cpu";
    navigation.search = new URLSearchParams("brand=amd");
    const onNavigate = vi.fn();
    show(null, onNavigate);

    const link = screen.getByRole("link", { name: "Log in" });
    expect(link).toHaveAttribute(
      "href",
      `/auth/login?redirect=${encodeURIComponent("/part/cpu?brand=amd")}`
    );

    await userEvent.click(link);
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("shows the account link and marks it current on /account", async () => {
    navigation.pathname = "/account";
    const onNavigate = vi.fn();
    show(alice, onNavigate);

    const link = screen.getByRole("link", { name: "alice_builder" });
    expect(link).toHaveAttribute("href", "/account");
    expect(link).toHaveAttribute("aria-current", "page");

    await userEvent.click(link);
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("does not mark the account link current on other pages", () => {
    navigation.pathname = "/build";
    show(alice);

    expect(screen.getByRole("link", { name: "alice_builder" })).not.toHaveAttribute("aria-current");
  });

  it("logs out when Log Out is clicked", async () => {
    post.mockResolvedValue({});
    const { setUser } = show(alice);

    await userEvent.click(screen.getByRole("button", { name: "Log Out" }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledExactlyOnceWith("/auth/logout");
      expect(setUser).toHaveBeenCalledWith(null);
      expect(navigation.push).toHaveBeenCalledWith("/auth/login");
    });
  });

  it("disables Log Out while logging out", async () => {
    let resolveLogout: () => void = () => {};
    post.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveLogout = resolve;
      })
    );
    show(alice);

    const button = screen.getByRole("button", { name: "Log Out" });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    resolveLogout();
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/auth/login"));
  });
});
