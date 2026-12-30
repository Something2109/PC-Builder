import { ContentName } from "@pc-builder/shared/article";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { clearLocalDraft, loadLocalDraft, LocalDraft, storeLocalDraft } from "./localDraft";

const draft: LocalDraft = {
  info: { title: "", standfirst: "S", topic: ["guide"], part: [], tag: [], cover: "/a.webp" },
  content: [{ id: "a", type: ContentName.Paragraph, content: "text" }],
  savedAt: new Date("2026-05-20T10:00:00Z"),
  updatedAt: new Date("2026-05-19T10:00:00Z"),
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it("gives back what was kept, even without a title, until it is cleared", () => {
  expect(loadLocalDraft("u1", "a")).toBeNull();

  storeLocalDraft("u1", "a", draft);
  expect(loadLocalDraft("u1", "a")).toEqual(draft);
  // The draft of one user, or article, is not the one of another
  expect(loadLocalDraft("u2", "a")).toBeNull();
  expect(loadLocalDraft("u1", "")).toBeNull();

  clearLocalDraft("u1", "a");
  expect(loadLocalDraft("u1", "a")).toBeNull();
});

it.each(["{", "null", '{"info":{},"content":[]}'])("leaves out what cannot be read: %s", (text) => {
  storeLocalDraft("u1", "a", draft);
  localStorage.setItem(localStorage.key(0)!, text);
  expect(loadLocalDraft("u1", "a")).toBeNull();
});

it("restores a draft saved before tags existed with an empty tag list", () => {
  const legacyInfo = { ...draft.info };
  Reflect.deleteProperty(legacyInfo, "tag");
  localStorage.setItem(
    "pc-builder:article-draft:u1:a",
    JSON.stringify({ ...draft, info: legacyInfo })
  );
  expect(loadLocalDraft("u1", "a")).toEqual({ ...draft, info: { ...legacyInfo, tag: [] } });
});

it("tells when the browser refuses to keep it", () => {
  expect(storeLocalDraft("u1", "a", draft)).toBe(true);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("full");
  });
  expect(storeLocalDraft("u1", "a", draft)).toBe(false);
});
