import type { Response } from "express";

import { requireServiceToken } from "./service-auth";

describe("requireServiceToken", () => {
  function status(token: string | undefined, header?: string) {
    let result = 200;
    const res = {
      status: (code: number) => {
        result = code;
        return { json: () => undefined };
      },
    } as unknown as Response;
    const next = jest.fn();

    requireServiceToken(token)({ headers: { "x-crawler-token": header } }, res, next);

    expect(next).toHaveBeenCalledTimes(result === 200 ? 1 : 0);
    return result;
  }

  it("only accepts the shared token", () => {
    expect(status("secret", "secret")).toBe(200);
    expect(status("secret", "wrong!")).toBe(403);
    expect(status("secret", "secret-longer")).toBe(403);
    expect(status("secret")).toBe(403);
  });

  it("refuses every request without a configured token", () => {
    expect(status("", "")).toBe(403);
  });
});
