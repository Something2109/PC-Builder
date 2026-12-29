import { renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, replaceMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

import { AuthContext } from "../components/provider/AuthContext";
import { useRefreshAction } from "./useRefreshAction";

function renderRefresh(pathname?: string | null) {
  const setUser = vi.fn();
  const value = { user: null, setUser, refresh: async () => {}, loading: false };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
  return { setUser, ...renderHook(() => useRefreshAction(pathname), { wrapper }) };
}

describe("useRefreshAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("stores the refreshed user and replaces with the safe redirect path", async () => {
    const user = { id: "u1", username: "alice", role: "user" };
    postMock.mockResolvedValue({ data: user });
    const { setUser } = renderRefresh("/build?step=2");

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/build?step=2"));
    expect(postMock).toHaveBeenCalledWith("/auth/refresh");
    expect(setUser).toHaveBeenCalledWith(user);
  });

  it("falls back to home for unsafe redirect targets", async () => {
    postMock.mockResolvedValue({ data: { id: "u1" } });
    renderRefresh("https://evil.example");

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/"));
  });

  it("sends the user to login carrying the safe redirect target when refresh fails", async () => {
    postMock.mockRejectedValue(new Error("Unauthorized"));
    const { setUser } = renderRefresh("/part/cpu");

    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith("/auth/login?redirect=%2Fpart%2Fcpu")
    );
    expect(setUser).not.toHaveBeenCalled();
  });
});
