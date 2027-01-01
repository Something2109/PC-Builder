import { useQuery, useQueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import QueryProvider from "./QueryProvider";

function ClientInspector() {
  const client = useQueryClient();
  const options = client.getDefaultOptions().queries;
  return (
    <div>
      <span>retry:{String(options?.retry)}</span>
      <span>refetch:{String(options?.refetchOnWindowFocus)}</span>
    </div>
  );
}

describe("QueryProvider", () => {
  it("provides a QueryClient with retry and window-focus refetch disabled", () => {
    render(
      <QueryProvider>
        <ClientInspector />
      </QueryProvider>
    );

    expect(screen.getByText("retry:false")).toBeInTheDocument();
    expect(screen.getByText("refetch:false")).toBeInTheDocument();
  });

  it("keeps the same QueryClient across re-renders and does not retry failed queries", async () => {
    const queryFn = vi.fn().mockRejectedValue(new Error("boom"));

    function FailingProbe() {
      const { isError } = useQuery({ queryKey: ["fail"], queryFn });
      return <span>{isError ? "failed" : "loading"}</span>;
    }

    const clients: unknown[] = [];
    function CaptureClient({ tick }: { tick: number }) {
      clients.push(useQueryClient());
      return <span>tick:{tick}</span>;
    }

    const { rerender } = render(
      <QueryProvider>
        <CaptureClient tick={1} />
        <FailingProbe />
      </QueryProvider>
    );

    expect(await screen.findByText("failed")).toBeInTheDocument();
    expect(queryFn).toHaveBeenCalledTimes(1);

    rerender(
      <QueryProvider>
        <CaptureClient tick={2} />
        <FailingProbe />
      </QueryProvider>
    );

    expect(screen.getByText("tick:2")).toBeInTheDocument();
    expect(clients[0]).toBe(clients[1]);
  });
});
