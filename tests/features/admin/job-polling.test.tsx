import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/components/providers/query-provider";
import {
  POLL_INTERVAL_MS,
  useBulkBatch,
  useImportJob,
} from "@/features/admin/hooks/use-job-polling";

function job(status: string, processed: number) {
  return {
    id: "job-1",
    status,
    total: 4,
    processed,
    succeeded: processed,
    failed: 0,
    createdAt: "2026-11-23T17:00:00Z",
    startedAt: null,
    finishedAt: null,
  };
}

function wrapper() {
  const client = createQueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

/** Responde en orden con los cuerpos dados; el último se repite. */
function mockSequence(bodies: unknown[], status = 200) {
  let call = 0;
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    const body = bodies[Math.min(call, bodies.length - 1)];
    call += 1;
    return Response.json(body, { status });
  });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useImportJob (polling)", () => {
  it("sondea cada 2 s y se detiene en estado terminal", async () => {
    const fetchSpy = mockSequence([
      job("queued", 0),
      job("processing", 2),
      job("completed", 4),
    ]);
    const { result } = renderHook(() => useImportJob("job-1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.data?.status).toBe("queued"));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe("/api/admin/users/import/job-1");

    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS));
    await waitFor(() => expect(result.current.data?.status).toBe("processing"));

    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS));
    await waitFor(() => expect(result.current.data?.status).toBe("completed"));
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5));
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("no consulta sin jobId", async () => {
    const fetchSpy = mockSequence([job("queued", 0)]);
    renderHook(() => useImportJob(null), { wrapper: wrapper() });
    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("no reintenta errores de permiso y expone el código", async () => {
    const fetchSpy = mockSequence(
      [{ title: "Sin permiso", status: 403, code: "forbidden" }],
      403,
    );
    const { result } = renderHook(() => useImportJob("job-1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({
      code: "forbidden",
      status: 403,
    });
    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("useBulkBatch (polling)", () => {
  it("sigue consultando estados desconocidos y para en completed", async () => {
    const batch = (status: string, sent: number) => ({
      id: "batch-1",
      subject: "Aviso",
      status,
      total: 2,
      sent,
      failed: 0,
      createdAt: "2026-11-23T17:00:00Z",
      finishedAt: null,
    });
    const fetchSpy = mockSequence([
      batch("throttled", 0),
      batch("completed", 2),
    ]);
    const { result } = renderHook(() => useBulkBatch("batch-1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.data?.status).toBe("throttled"));
    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS));
    await waitFor(() => expect(result.current.data?.status).toBe("completed"));

    await act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3));
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
