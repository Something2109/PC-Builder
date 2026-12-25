import { AxiosError, InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it } from "vitest";

import axiosInstance from "./axios";

/** A backend which only accepts the CSRF token of the current session. */
function fakeBackend() {
  const calls: string[] = [];
  const state = { session: 1, calls };

  axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    calls.push(`${config.method} ${config.url}`);
    const response = { data: {}, status: 200, statusText: "", headers: {}, config };

    if (config.url === "/auth/csrf") {
      document.cookie = `CSRF_Token=token-${state.session}`;
      return response;
    }
    if (
      config.method === "get" ||
      config.url?.startsWith("/auth/") ||
      config.headers["X-CSRF-Token"] === `token-${state.session}`
    )
      return response;

    throw new AxiosError(
      "Forbidden",
      "ERR",
      config,
      {},
      {
        ...response,
        status: 403,
        data: { message: "Invalid CSRF token." },
      }
    );
  };

  return state;
}

describe("CSRF token", () => {
  beforeEach(() => {
    document.cookie = "CSRF_Token=; max-age=0";
  });

  it("is requested once before the first protected requests", async () => {
    const { calls } = fakeBackend();

    await Promise.all([axiosInstance.post("/build/cpu"), axiosInstance.post("/build/validate")]);
    await axiosInstance.post("/build/ram");

    expect(calls.filter((call) => call === "get /auth/csrf")).toHaveLength(1);
    expect(calls).toHaveLength(4);
  });

  it("is not needed to read or to sign in", async () => {
    const { calls } = fakeBackend();

    await axiosInstance.get("/part");
    await axiosInstance.post("/auth/login");

    expect(calls).not.toContain("get /auth/csrf");
  });

  it("is renewed once when the session changed", async () => {
    const backend = fakeBackend();
    await axiosInstance.post("/build/cpu");
    backend.session = 2;

    await expect(axiosInstance.post("/build/cpu")).resolves.toMatchObject({ status: 200 });
  });
});
