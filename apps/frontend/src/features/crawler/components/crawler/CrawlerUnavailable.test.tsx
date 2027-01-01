import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { describe, expect, it, vi } from "vitest";

import CrawlerUnavailable from "./CrawlerUnavailable";

describe("CrawlerUnavailable", () => {
  it("shows an alert with the axios response message when available", async () => {
    const onRetry = vi.fn();
    const error = Object.assign(new AxiosError("Service down"), {
      response: { data: { message: "Connection refused" } },
    });

    render(<CrawlerUnavailable error={error} onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "The crawler cannot be reached" })
    ).toBeInTheDocument();
    expect(screen.getByText("Connection refused")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("omits the detail line for non-axios errors", () => {
    render(<CrawlerUnavailable error={new Error("raw error")} onRetry={vi.fn()} />);

    expect(screen.queryByText("raw error")).not.toBeInTheDocument();
  });
});
