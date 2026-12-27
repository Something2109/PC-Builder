import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DisplayNameForm } from "./DisplayNameForm";

const { post, refresh } = vi.hoisted(() => ({ post: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: { post } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const field = () => screen.getByLabelText<HTMLInputElement>("Display name");
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save the name" }));

beforeEach(() => {
  post.mockReset();
  refresh.mockReset();
});

describe("DisplayNameForm", () => {
  it("saves the name, and shows it as it is saved", async () => {
    post.mockResolvedValue({ data: { name: "Lan Anh" } });
    render(<DisplayNameForm username="some/user" name={null} />);
    expect(field()).toHaveValue("");
    expect(field()).toHaveAttribute("placeholder", "some/user");

    type("  Lan Anh ");
    save();

    expect(await screen.findByText("Your name is saved.")).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith("/user/some%2Fuser", { name: "  Lan Anh " });
    expect(field()).toHaveValue("Lan Anh");
    expect(refresh).toHaveBeenCalled();
  });

  it("can take the name away", async () => {
    post.mockResolvedValue({ data: { name: null } });
    render(<DisplayNameForm username="some-user" name="Lan Anh" />);
    expect(field()).toHaveValue("Lan Anh");

    type("");
    save();

    expect(await screen.findByText("Your name is saved.")).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith("/user/some-user", { name: "" });
  });

  it("refuses a name which is too long without asking the backend", async () => {
    render(<DisplayNameForm username="some-user" name={null} />);
    type("x".repeat(101));
    save();

    expect(await screen.findByText("The name is too long.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 500, data: {} }, "Could not save the name. Please try again."],
    [undefined, "Cannot connect to server."],
  ])("keeps what was typed when it fails: %#", async (response, message) => {
    post.mockRejectedValue({ response });
    render(<DisplayNameForm username="some-user" name={null} />);
    type("Lan Anh");
    save();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(field()).toHaveValue("Lan Anh");
  });
});
