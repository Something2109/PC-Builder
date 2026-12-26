import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ChangePasswordForm } from "./ChangePasswordForm";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ username: "some-user" }) }));

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const fill = (current: string, next: string, confirm = next) => {
  type("Current password", current);
  type("New password", next);
  type("Confirm new password", confirm);
};
const send = () => fireEvent.click(screen.getByRole("button", { name: "Change password" }));

describe("ChangePasswordForm", () => {
  beforeEach(() => {
    post.mockReset();
    render(<ChangePasswordForm />);
  });

  it("changes the password, says so and forgets what was typed", async () => {
    post.mockResolvedValue({ status: 204 });
    fill("old password", "new password");
    send();

    expect(await screen.findByText("Your password is changed.")).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith("/account/password", {
      currentPassword: "old password",
      newPassword: "new password",
    });
    for (const label of ["Current password", "New password", "Confirm new password"])
      expect(field(label)).toHaveValue("");
  });

  it("tells the password managers what each field is", () => {
    expect(field("Current password")).toHaveAttribute("autocomplete", "current-password");
    expect(field("New password")).toHaveAttribute("autocomplete", "new-password");
    expect(field("Confirm new password")).toHaveAttribute("autocomplete", "new-password");
    expect(document.querySelector("[autocomplete=username]")).toHaveValue("some-user");
  });

  it.each([
    ["a short password", "short", "short", /at least 8 characters/],
    ["more than 72 bytes", "é".repeat(37), "é".repeat(37), /too long/],
    ["the same password", "old password", "old password", /must be different/],
    ["two different passwords", "new password", "new passwort", /not the same/],
  ])("refuses %s without asking the backend", async (_, next, confirm, message) => {
    fill("old password", next, confirm);
    send();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("says that the current password is wrong, until it is changed", async () => {
    const message = "The current password is wrong.";
    post.mockRejectedValue({ response: { status: 400, data: { currentPassword: message } } });
    fill("bad password", "new password");
    send();

    expect(await screen.findByText(message)).toBeInTheDocument();
    type("Current password", "old password");
    await waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
  });

  it.each([
    [{ status: 429, data: "<html></html>" }, /Too many attempts/],
    [{ status: 500, data: { message: "Internal server error" } }, /Could not change/],
    [undefined, /Cannot connect/],
  ])("explains the failure %#, and never logs the passwords", async (response, message) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValue({ response });
    fill("old password", "new password");
    send();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
