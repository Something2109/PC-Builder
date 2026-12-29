import { JwtPayload, Roles } from "@pc-builder/shared/user";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthContext } from "./AuthContext";
import { Guard, GuardProps } from "./Guard";

const makeUser = (role: Roles): JwtPayload => ({
  id: "00000000-0000-4000-8000-000000000001",
  username: "tester_user",
  role,
});

function show(user: JwtPayload | null, props: Omit<GuardProps, "children">) {
  return render(
    <AuthContext.Provider value={{ user, setUser: vi.fn(), refresh: vi.fn(), loading: false }}>
      <Guard {...props}>
        <span>Secret content</span>
      </Guard>
    </AuthContext.Provider>
  );
}

describe("Guard", () => {
  it("renders nothing by default when signed out", () => {
    const { container } = show(null, {});

    expect(container).toBeEmptyDOMElement();
  });

  it("renders the fallback when signed out", () => {
    show(null, { fallback: <span>Please sign in</span> });

    expect(screen.getByText("Please sign in")).toBeInTheDocument();
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });

  it("renders children for any signed-in user when no roles are required", () => {
    show(makeUser(Roles.USER), {});

    expect(screen.getByText("Secret content")).toBeInTheDocument();
  });

  it("checks a single required role", () => {
    show(makeUser(Roles.ADMIN), { roles: Roles.ADMIN });
    expect(screen.getByText("Secret content")).toBeInTheDocument();

    show(makeUser(Roles.USER), { roles: Roles.ADMIN, fallback: <span>Denied</span> });
    expect(screen.getByText("Denied")).toBeInTheDocument();
  });

  it("checks an array of allowed roles", () => {
    show(makeUser(Roles.GUEST), { roles: [Roles.ADMIN, Roles.GUEST] });
    expect(screen.getByText("Secret content")).toBeInTheDocument();

    show(makeUser(Roles.USER), {
      roles: [Roles.ADMIN, Roles.GUEST],
      fallback: <span>Denied</span>,
    });
    expect(screen.getByText("Denied")).toBeInTheDocument();
  });
});
