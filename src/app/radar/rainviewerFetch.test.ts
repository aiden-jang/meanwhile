import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function setup() {
  vi.resetModules();
  const fetch = vi.fn(async () => new Response(new Blob(["radar"], { type: "image/png" })));
  vi.stubGlobal("fetch", fetch);
  const { rainviewerFetch, RainviewerConnectionError } = await import("./rainviewerFetch");
  return { fetch, load: rainviewerFetch, RainviewerConnectionError, signal: new AbortController().signal };
}

test("reopening reuses successful tiles while expired catalogues refresh", async () => {
  vi.useFakeTimers();
  const { fetch, load, signal } = await setup();
  const first = await load("tile", signal);
  expect(await load("tile", signal)).toBe(first);
  await load("catalogue", signal, 60_000);
  await vi.advanceTimersByTimeAsync(60_001);
  await load("catalogue", signal, 60_000);
  await load("tile", signal);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("rapid retries stay below the provider limit and pending waits abort on exit", async () => {
  vi.useFakeTimers();
  const { fetch, load, signal } = await setup();
  for (let i = 0; i < 80; i++) await load(`tile-${i}`, signal);
  const controller = new AbortController();
  const pending = load("extra", controller.signal);
  const rejected = expect(pending).rejects.toThrow();
  expect(fetch).toHaveBeenCalledTimes(80);
  controller.abort();
  await rejected;
  await vi.advanceTimersByTimeAsync(60_001);
  await load("extra", signal);
  expect(fetch).toHaveBeenCalledTimes(81);
});

test("unsuccessful and invalid responses never enter the cache", async () => {
  const { fetch, load, signal } = await setup();
  fetch.mockResolvedValueOnce(new Response("down", { status: 429 }));
  await expect(load("tile", signal)).rejects.toThrow();
  fetch.mockResolvedValueOnce(new Response("<html/>"));
  await expect(load("tile", signal)).rejects.toThrow();
  await load("tile", signal);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("a connection lost while reading a tile is distinct from an HTTP error", async () => {
  const { fetch, load, signal, RainviewerConnectionError } = await setup();
  const interrupted = new TypeError("Connection interrupted");
  fetch.mockResolvedValueOnce(
    new Response(new ReadableStream({ start: (stream) => stream.error(interrupted) })),
  );
  await expect(load("tile", signal)).rejects.toBeInstanceOf(RainviewerConnectionError);
  fetch.mockResolvedValueOnce(new Response("scan too old", { status: 404 }));
  await expect(load("tile", signal)).rejects.not.toBeInstanceOf(RainviewerConnectionError);
});

test.each(["headers", "body"])(
  "a stalled %s read expires even if the transport ignores abort",
  async (phase) => {
    vi.useFakeTimers();
    const { fetch, load, signal, RainviewerConnectionError } = await setup();
    let finish!: (response: Response) => void;
    const delayed = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    const response = new Response(new Blob(["old"], { type: "image/png" }));
    if (phase === "body") {
      const stalled = new Response();
      vi.spyOn(stalled, "blob").mockImplementation(() => delayed.then((value) => value.blob()));
      fetch.mockResolvedValueOnce(stalled);
    } else fetch.mockReturnValueOnce(delayed);
    const expired = expect(load("tile", signal)).rejects.toBeInstanceOf(RainviewerConnectionError);
    await vi.advanceTimersByTimeAsync(14_000);
    await expired;
    const fresh = await load("tile", signal);
    finish(response);
    await vi.advanceTimersByTimeAsync(0);
    expect(await load("tile", signal)).toBe(fresh);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  },
);

test("leaving cancels a stalled read without reporting a provider interruption", async () => {
  vi.useFakeTimers();
  const { fetch, load } = await setup();
  fetch.mockReturnValueOnce(new Promise(() => {}));
  const controller = new AbortController();
  const result = load("tile", controller.signal);
  controller.abort();
  await expect(result).rejects.toBe(controller.signal.reason);
  expect(vi.getTimerCount()).toBe(0);
});
