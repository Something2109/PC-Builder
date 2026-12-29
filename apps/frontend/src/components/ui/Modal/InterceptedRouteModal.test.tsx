import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import InterceptedRouteModal from "./InterceptedRouteModal";

const back = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back }),
}));

beforeEach(() => {
  back.mockReset();
});

describe("InterceptedRouteModal", () => {
  it("opens with a default title and navigates back when closed", async () => {
    const user = userEvent.setup();

    render(
      <InterceptedRouteModal>
        <p>Specs body</p>
      </InterceptedRouteModal>
    );

    expect(await screen.findByRole("heading", { name: "Hardware Details" })).toBeInTheDocument();
    expect(screen.getByText("Specs body")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close modal" }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("shows a custom title and navigates back on Escape", async () => {
    render(
      <InterceptedRouteModal title="Ryzen 7">
        <p>Details</p>
      </InterceptedRouteModal>
    );

    expect(await screen.findByRole("heading", { name: "Ryzen 7" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(back).toHaveBeenCalledTimes(1);
  });
});
