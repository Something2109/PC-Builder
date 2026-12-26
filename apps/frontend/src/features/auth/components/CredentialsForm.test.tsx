import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CredentialsForm } from "./CredentialsForm";

const post = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const send = () => fireEvent.click(screen.getByRole("button", { name: "Create account" }));

describe("CredentialsForm to create an account", () => {
  beforeEach(() => {
    post.mockReset();
    push.mockReset();
    render(<CredentialsForm mode="signup" pathname="/build" />);
  });

  it("creates the account and goes back to the page", async () => {
    post.mockResolvedValue({ data: { username: "new-user" } });
    fill("Username", "new-user");
    fill("Password", "long enough");
    fill("Confirm password", "long enough");
    send();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/build"));
    expect(post).toHaveBeenCalledWith("/auth/signup", {
      username: "new-user",
      password: "long enough",
    });
  });

  it("refuses two different passwords, also when the first one changes last", async () => {
    fill("Username", "new-user");
    fill("Password", "long enough");
    expect(screen.queryByText(/not the same/)).not.toBeInTheDocument();
    fill("Confirm password", "long enough");
    fill("Password", "changed after");

    expect(await screen.findByText(/not the same/)).toBeInTheDocument();
    send();
    await waitFor(() => expect(post).not.toHaveBeenCalled());
  });

  it("tells what is wrong with a new username", async () => {
    fill("Username", "with some spaces");
    expect(await screen.findByText("Username cannot have spaces.")).toBeInTheDocument();
  });

  it("says when the username is taken", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValue({ response: { status: 409, data: { message: "used" } } });
    fill("Username", "old-user");
    fill("Password", "long enough");
    fill("Confirm password", "long enough");
    send();

    expect(await screen.findByText("This username is already taken.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("links to the sign in, which comes back to the same page", () => {
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/auth/login?redirect=%2Fbuild"
    );
  });
});
