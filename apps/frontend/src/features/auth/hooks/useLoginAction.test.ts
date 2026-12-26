import { describe, expect, it } from "vitest";

import { getLoginError } from "./useLoginAction";

describe("getLoginError", () => {
  it("keeps the explanation of the backend", () => {
    const data = { password: "Wrong password" };

    expect(getLoginError({ status: 401, data })).toEqual(data);
  });

  it("explains the login limit, which nginx answers with a page", () => {
    expect(getLoginError({ status: 429, data: "<html></html>" }).message).toMatch(/Too many/);
  });

  it("says that the username of a new account is taken", () => {
    const data = { message: "Username someone has been used" };

    expect(getLoginError({ status: 409, data }, "signup").username).toMatch(/taken/);
  });

  it("always has a message when the answer cannot be read", () => {
    expect(getLoginError({ status: 502, data: "<html></html>" }).message).toBeTruthy();
    expect(getLoginError().message).toBeTruthy();
  });
});
