import { CreateSavedBuildSchema, MAX_BUILD_PARTS } from "@pc-builder/shared/build/saved";
import { Products } from "@pc-builder/shared/part";
import { ChangePasswordOptions, DisplayName, SignUpOptions } from "@pc-builder/shared/user";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { getLoginError } from "@/features/auth/hooks/useLoginAction";

import { createAnswers } from "./answers";
import { messagesOf } from "./messages";

const answer = createAnswers(messagesOf("vi").answers, "vi");

/** The messages a schema gives for a value. */
function messagesFor(schema: z.ZodType, value: unknown) {
  const { error } = schema.safeParse(value);
  return (error?.issues ?? []).map(({ message }) => message);
}

describe("the messages in Vietnamese", () => {
  const id = "7d2ff7ab-4e3d-4bd5-9a5c-1d9b2f1b1c0e";

  it.each([
    [CreateSavedBuildSchema, { name: " ", parts: { [Products.CPU]: id } }],
    [CreateSavedBuildSchema, { name: "x".repeat(101), parts: { [Products.CPU]: id } }],
    [CreateSavedBuildSchema, { name: "x", parts: {} }],
    [CreateSavedBuildSchema, { name: "x", parts: { [Products.CPU]: "none" } }],
    [
      CreateSavedBuildSchema,
      { name: "x", parts: { [Products.RAM]: Array(MAX_BUILD_PARTS + 1).fill(id) } },
    ],
    [SignUpOptions, { username: "short", password: "short" }],
    [SignUpOptions, { username: "x".repeat(256), password: "x".repeat(73) }],
    [SignUpOptions, { username: "with a space", password: "long enough" }],
    [DisplayName, "x".repeat(101)],
    [ChangePasswordOptions, { currentPassword: "", newPassword: "long enough" }],
  ])("has what a shared schema says: %#", (schema, value) => {
    const messages = messagesFor(schema, value);

    expect(messages).not.toEqual([]);
    messages.forEach((message) => expect(answer(message)).not.toBe(message));
  });

  it("keeps the number of a message", () => {
    expect(answer("You can keep 50 builds. Delete one to save another.")).toBe(
      "Bạn chỉ lưu được 50 cấu hình. Hãy xóa bớt để lưu cấu hình khác."
    );
  });

  it("keeps the name of a message, whatever is in it", () => {
    expect(answer("No username match some-user-42")).toBe(
      "Không có tài khoản nào tên là some-user-42"
    );
  });

  it.each([
    getLoginError(),
    getLoginError({ status: 429, data: "" }),
    getLoginError({ status: 502, data: "" }),
    getLoginError({ status: 502, data: "" }, "signup"),
    getLoginError({ status: 409, data: {} }, "signup"),
  ])("has what the sign in form says: %o", (error) => {
    Object.values(error).forEach((message) => expect(answer(message)).not.toBe(message));
  });

  it("leaves an unknown message in English", () => {
    expect(answer("Something new")).toBe("Something new");
  });
});
