import Build from "@pc-builder/shared/build";
import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuildProvider } from "../hooks/BuildContext";
import { ValidationProvider } from "../hooks/Validation";
import BuildValidateForm from "./BuildValidateForm";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { post } }));

const cpu: Part.Summary<Products.CPU> = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 5",
  slug: "ryzen-5",
  brand: "AMD",
  series: "Ryzen",
  image_url: "https://example.com/cpu.png",
};

function show(initial: Build.Details<Part.Summary> = {}) {
  if (Object.keys(initial).length > 0) {
    localStorage.setItem("pc-builder:build", JSON.stringify(initial));
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BuildProvider>
        <ValidationProvider>
          <BuildValidateForm />
        </ValidationProvider>
      </BuildProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  post.mockReset();
});

describe("BuildValidateForm", () => {
  it("renders nothing when validation is neither pending nor failed", () => {
    const { container } = show();

    expect(container).toBeEmptyDOMElement();
  });

  it("shows Checking... while validation is running", async () => {
    let resolveValidate: (value: unknown) => void = () => {};
    post.mockReturnValue(
      new Promise((resolve) => {
        resolveValidate = resolve;
      })
    );
    show({ [Products.CPU]: cpu });

    expect(await screen.findByText("Checking...")).toBeInTheDocument();

    resolveValidate({ data: { issues: [] } });
    await waitFor(() => expect(screen.queryByText("Checking...")).not.toBeInTheDocument());
  });

  it("shows Try again after a failure and retries validation when clicked", async () => {
    post.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce({ data: { issues: [] } });
    show({ [Products.CPU]: cpu });

    const retry = await screen.findByRole("button", { name: "Try again" });
    await userEvent.click(retry);

    await waitFor(() => {
      expect(post).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    });
  });
});
