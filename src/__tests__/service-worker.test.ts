import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

type FetchEvent = {
  request: { method: string; mode: string; url: string };
  respondWith: (response: Promise<unknown>) => void;
  waitUntil: (work: Promise<unknown>) => void;
};

function startWorker(fetcher: (request: unknown) => Promise<unknown>) {
  const handlers = new Map<string, (event: FetchEvent) => void>();
  const cachePut = vi.fn(async () => undefined);
  const offlinePage = { status: 200, offline: true };
  const cacheMatch = vi.fn(async (key: unknown) =>
    key === "/offline.html" ? offlinePage : undefined
  );
  const scope = {
    self: {
      location: { origin: "https://medfreela.example" },
      addEventListener: (name: string, handler: (event: FetchEvent) => void) =>
        handlers.set(name, handler),
    },
    caches: {
      match: cacheMatch,
      open: async () => ({ put: cachePut }),
    },
    fetch: fetcher,
    URL,
    Promise,
    Set,
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), scope);

  async function dispatch(url: string, mode = "navigate") {
    let result: Promise<unknown> | undefined;
    handlers.get("fetch")?.({
      request: { method: "GET", mode, url },
      respondWith: (response) => { result = response; },
      waitUntil: () => undefined,
    });
    return result ? await result : undefined;
  }

  return { dispatch, cachePut, cacheMatch, offlinePage };
}

describe("service worker", () => {
  it("does not store authenticated navigation or API responses", async () => {
    const response = { status: 200, ok: true, clone: () => response };
    const fetcher = vi.fn(async () => response);
    const worker = startWorker(fetcher);

    expect(await worker.dispatch("https://medfreela.example/medico/ganhos")).toBe(response);
    expect(await worker.dispatch("https://medfreela.example/api/medico/documentos", "cors")).toBeUndefined();
    expect(worker.cachePut).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("shows a cached public offline page when navigation has no network", async () => {
    const worker = startWorker(async () => { throw new Error("offline"); });
    expect(await worker.dispatch("https://medfreela.example/clinica")).toBe(worker.offlinePage);
    expect(worker.cacheMatch).toHaveBeenCalledWith("/offline.html");
    expect(worker.cachePut).not.toHaveBeenCalled();
  });
});
