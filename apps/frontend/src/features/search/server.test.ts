import { beforeEach, describe, expect, it, vi } from "vitest";

import { findPages } from "./server";

const gskill = { id: 2, name: "G.Skill", slug: "g-skill", kinds: [] };
const series = { id: 7, name: "Trident Z™", slug: "trident-z", total: 3, inStock: 0 };

let down: boolean;

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  down = false;
  const answers: Record<string, unknown> = {
    "/api/brand/catalog": [gskill],
    "/api/brand/catalog/g-skill": { ...gskill, series: [series] },
    "/api/series": [
      { name: series.name, brand: { name: gskill.name } },
      // Without parts, so without a page.
      { name: "Empty", brand: { name: gskill.name } },
    ],
  };
  vi.stubGlobal("fetch", async (url: URL) => {
    if (down) throw new Error("down");
    return Response.json(answers[url.pathname]);
  });
});

describe("findPages", () => {
  it.each([
    ["g.skill", "/brand/g-skill"],
    ["G Skill", "/brand/g-skill"],
    ["trident z", "/brand/g-skill/series/trident-z"],
    ["Hacom", "/shop/hacom"],
    ["hacom.vn", "/shop/hacom"],
    ["An Phát", "/shop/anphatpc"],
    ["an phat pc", "/shop/anphatpc"],
  ])("finds the page of %s", async (search, href) => {
    expect((await findPages(search)).map((page) => page.href)).toEqual([href]);
  });

  it.each(["", "...", "skill", "Empty", "RTX 4070"])("finds nothing for %j", async (search) => {
    expect(await findPages(search)).toEqual([]);
  });

  it("finds nothing when the names cannot be read", async () => {
    down = true;
    expect(await findPages("hacom")).toEqual([]);
  });
});
