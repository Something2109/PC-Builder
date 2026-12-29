import { Detail, JwtPayload, Roles } from "@pc-builder/shared/user";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authHeaders, getAccount, verifyToken } from "./AuthServer";

const getCookie = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: getCookie })),
}));

const fetchMock = vi.fn<typeof fetch>();

const jwtUser: JwtPayload = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice/builder",
  role: Roles.USER,
};

const account: Detail = {
  ...jwtUser,
  name: "Alice",
  email: "alice@example.com",
};

beforeEach(() => {
  getCookie.mockReset();
  fetchMock.mockReset();
  vi.stubEnv("BACKEND_HOST", "http://backend.test");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("authHeaders", () => {
  it("returns empty headers without an access cookie", async () => {
    getCookie.mockReturnValue(undefined);
    expect(await authHeaders()).toEqual({});

    getCookie.mockReturnValue({ value: "" });
    expect(await authHeaders()).toEqual({});
  });

  it("forwards the access cookie", async () => {
    getCookie.mockReturnValue({ value: "tok-123" });
    expect(await authHeaders()).toEqual({ Cookie: "access=tok-123" });
  });
});

describe("verifyToken", () => {
  it("returns null without calling fetch when there is no cookie", async () => {
    getCookie.mockReturnValue(undefined);

    expect(await verifyToken()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the verified user on a successful response", async () => {
    getCookie.mockReturnValue({ value: "tok-123" });
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ user: jwtUser }), { status: 200 }));

    expect(await verifyToken()).toEqual(jwtUser);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(new URL("http://backend.test/api/auth/me"), {
      method: "GET",
      headers: { Cookie: "access=tok-123" },
    });
  });

  it("returns null on a non-ok response", async () => {
    getCookie.mockReturnValue({ value: "tok-bad" });
    fetchMock.mockResolvedValue(new Response("Unauthorized", { status: 401 }));

    expect(await verifyToken()).toBeNull();
  });

  it("returns null when fetch throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getCookie.mockReturnValue({ value: "tok-123" });
    fetchMock.mockRejectedValue(new Error("network down"));

    expect(await verifyToken()).toBeNull();
  });
});

describe("getAccount", () => {
  it("returns null when token verification fails", async () => {
    getCookie.mockReturnValue(undefined);

    expect(await getAccount()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the encoded username with no-store and returns the account", async () => {
    getCookie.mockReturnValue({ value: "tok-123" });
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: jwtUser }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(account), { status: 200 }));

    expect(await getAccount()).toEqual(account);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      new URL("http://backend.test/api/user/alice%2Fbuilder"),
      {
        cache: "no-store",
        headers: { Cookie: "access=tok-123" },
      }
    );
  });

  it("returns null when reading the account fails or throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getCookie.mockReturnValue({ value: "tok-123" });
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: jwtUser }), { status: 200 }))
      .mockResolvedValueOnce(new Response("fail", { status: 500 }));
    expect(await getAccount()).toBeNull();

    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: jwtUser }), { status: 200 }))
      .mockRejectedValueOnce(new Error("down"));
    expect(await getAccount()).toBeNull();
  });
});
