import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthField, FieldError } from "./AuthField";

// LockIcon and UserIcon are purely presentational icons and are skipped.

describe("FieldError", () => {
  it("shows the given message", () => {
    render(<FieldError message="Username is required." />);

    expect(screen.getByText("Username is required.")).toBeInTheDocument();
  });
});

describe("AuthField", () => {
  it("connects the label to the input and reports typed text", async () => {
    const onChange = vi.fn();
    render(
      <AuthField
        label="Username"
        name="username"
        icon={<span aria-hidden>icon</span>}
        value=""
        onChange={onChange}
        placeholder="Enter your username"
      />
    );

    const input = screen.getByLabelText("Username");
    expect(input).toHaveAttribute("placeholder", "Enter your username");

    await userEvent.type(input, "a");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("omits the password toggle button when toggling is not enabled", () => {
    render(
      <AuthField
        label="Password"
        name="password"
        type="password"
        icon={<span aria-hidden>icon</span>}
        value="secret"
        onChange={vi.fn()}
      />
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the password toggle button with the right label and toggles on click", async () => {
    const onTogglePassword = vi.fn();
    const { rerender } = render(
      <AuthField
        label="Password"
        name="password"
        type="password"
        icon={<span aria-hidden>icon</span>}
        value="secret"
        onChange={vi.fn()}
        togglePassword
        onTogglePassword={onTogglePassword}
        showPasswordState={false}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(onTogglePassword).toHaveBeenCalledTimes(1);

    rerender(
      <AuthField
        label="Password"
        name="password"
        type="text"
        icon={<span aria-hidden>icon</span>}
        value="secret"
        onChange={vi.fn()}
        togglePassword
        onTogglePassword={onTogglePassword}
        showPasswordState
      />
    );

    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });
});
