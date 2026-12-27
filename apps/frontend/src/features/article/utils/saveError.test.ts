import { AxiosError, AxiosResponse } from "axios";
import { expect, it } from "vitest";

import { saveErrorMessage } from "./saveError";

const refused = (data: unknown) =>
  new AxiosError("Request failed with status code 400", "", undefined, undefined, {
    data,
  } as AxiosResponse);

it("tells which field of which block is wrong", () => {
  const data = { title: "Too short", content: { 1: { content: { 0: { id: "Used twice" } } } } };
  expect(saveErrorMessage(refused(data), "Not saved.")).toBe(
    "Not saved.\ntitle: Too short\ncontent.1.content.0.id: Used twice"
  );
});

it("gives the message of the backend, or of the error", () => {
  const data = { statusCode: 413, message: "request entity too large" };
  expect(saveErrorMessage(refused(data), "Not saved.")).toBe("request entity too large");
  expect(saveErrorMessage(refused("<html>"), "Not saved.")).toBe(
    "Request failed with status code 400"
  );
  expect(saveErrorMessage(new Error("Offline"), "Not saved.")).toBe("Offline");
  expect(saveErrorMessage(null, "Not saved.")).toBe("Not saved.");
});
