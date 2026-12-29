import { Tokens } from "@pc-builder/shared/API";
import { Request } from "express";

import { getAccessToken } from "./tokens";

describe("getAccessToken", () => {
  it("returns the access token cookie when present", () => {
    const request = { cookies: { [Tokens.ACCESS]: "Bearer abc.def.ghi" } } as unknown as Request;

    expect(getAccessToken(request)).toBe("Bearer abc.def.ghi");
  });

  it("returns an empty string when cookies are missing or lack the access token", () => {
    expect(getAccessToken({} as unknown as Request)).toBe("");
    expect(
      getAccessToken({ cookies: { [Tokens.REFRESH]: "Bearer refresh" } } as unknown as Request)
    ).toBe("");
    expect(getAccessToken({ cookies: { [Tokens.ACCESS]: undefined } } as unknown as Request)).toBe(
      ""
    );
    expect(getAccessToken({ cookies: { [Tokens.ACCESS]: null } } as unknown as Request)).toBe("");
  });
});
