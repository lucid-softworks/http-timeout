import { describe, expect, it, vi } from "vitest";

import { fetchWithTimeout, HttpTimeoutError } from "../src/index.js";

describe("HTTP timeout", () => {
  it("validates timeout values", async () => {
    await Promise.all(
      [-1, Number.POSITIVE_INFINITY].map(async (timeout) =>
        expect(
          fetchWithTimeout("https://example.com", timeout),
        ).rejects.toThrow(RangeError),
      ),
    );
  });

  it("returns responses and clears its timer", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok"));
    expect(
      await (
        await fetchWithTimeout(
          "https://example.com",
          10,
          {},
          { fetch: fetcher },
        )
      ).text(),
    ).toBe("ok");
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it("aborts at the deadline with a contextual error", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>((_input, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(init.signal?.reason),
          { once: true },
        );
      });
    });
    const pending = fetchWithTimeout(
      "https://example.com",
      50,
      {},
      { fetch: fetcher },
    );
    const settled = pending.then(
      () => undefined,
      (error: unknown) => error,
    );
    await vi.advanceTimersByTimeAsync(50);
    expect(await settled).toEqual(new HttpTimeoutError(50));
    vi.useRealTimers();
  });

  it("combines init and option signals", async () => {
    const fetcher = vi.fn<typeof fetch>(async (_input, init) => {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      return new Response();
    });
    await fetchWithTimeout(
      "https://example.com",
      100,
      { signal: new AbortController().signal },
      { fetch: fetcher, signal: new AbortController().signal },
    );
  });

  it("uses global fetch by default", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("global"));
    expect(
      await (await fetchWithTimeout("https://example.com", 100)).text(),
    ).toBe("global");
    fetchMock.mockRestore();
  });
});
