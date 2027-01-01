import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, pushMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: { post: postMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

import { AuthContext } from "../components/provider/AuthContext";
import { useLogoutAction } from "./useLogoutAction";

function renderLogout(setUser = vi.fn()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={{ user: null, setUser, refresh: async () => {}, loading: false }}>
      {children}
    </AuthContext.Provider>
  );
  return { setUser, ...renderHook(() => useLogoutAction(), { wrapper }) };
}

describe("useLogoutAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("logs out, clears user, and redirects to login", async () => {
    postMock.mockResolvedValue({});
    const { result, setUser } = renderLogout();

    await act(async () => {
      result.current[1]();
    });

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/auth/login"));
    expect(postMock).toHaveBeenCalledWith("/auth/logout");
    expect(setUser).toHaveBeenCalledWith(null);
  });

  it("alerts string error data from the server", async () => {
    postMock.mockRejectedValue(
      new AxiosError("Fail", "ERR_BAD_REQUEST", undefined, undefined, {
        data: "Session expired",
      } as AxiosResponse)
    );
    const { result, setUser } = renderLogout();

    await act(async () => {
      result.current[1]();
    });

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Session expired"));
    expect(setUser).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("alerts a connection fallback when error data is not a string", async () => {
    postMock.mockRejectedValue(new AxiosError("Network Error"));
    const { result } = renderLogout();

    await act(async () => {
      result.current[1]();
    });

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Cannot connect to server."));
  });
});
