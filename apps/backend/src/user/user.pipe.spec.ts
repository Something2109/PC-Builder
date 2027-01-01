import { Roles } from "@pc-builder/shared/user";

import { UserFilterPipe } from "./user.pipe";

describe("UserFilterPipe", () => {
  const pipe = new UserFilterPipe();

  it("returns default pagination options without role when query is empty", () => {
    const result = pipe.transform({});

    expect(result).toEqual({ page: 1, limit: 50 });
    expect("role" in result).toBe(false);
  });

  it("parses pagination and sort options alongside valid roles", () => {
    const result = pipe.transform({
      page: "2",
      limit: "25",
      sort_key: "username",
      sort_order: "DESC",
      role: Roles.ADMIN,
    });

    expect(result).toEqual({
      page: 2,
      limit: 25,
      sort_key: "username",
      sort_order: "desc",
      role: [Roles.ADMIN],
    });
  });

  it("filters out invalid roles from an array and keeps valid ones", () => {
    const result = pipe.transform({
      role: [Roles.ADMIN, "superadmin", Roles.GUEST, ""],
    });

    expect(result.role).toEqual([Roles.ADMIN, Roles.GUEST]);
  });

  it("omits role when only invalid role values are provided", () => {
    expect("role" in pipe.transform({ role: "invalid" })).toBe(false);
    expect("role" in pipe.transform({ role: ["invalid", "unknown"] })).toBe(false);
  });
});
