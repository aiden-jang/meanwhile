import { it, expect, vi } from "vitest";
import type { SourceHandlers } from "../sources/types";
import { createFeed } from "./feed";

const start = vi.hoisted(() => ({ usgs: vi.fn<(handlers: SourceHandlers) => void>(), emsc: vi.fn() }));
vi.mock("../sources/usgs", () => ({
  usgsSeedFor: () => "",
  createUsgsSource: () => ({ id: "usgs", start: start.usgs, stop: vi.fn() }),
}));
vi.mock("../sources/emsc", () => ({
  createEmscSource: () => ({ id: "emsc", start: start.emsc, stop: vi.fn() }),
}));

it("retries just the failed source once without interrupting its peer or an archive", () => {
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  try {
    const feed = createFeed(100);
    feed.start();
    const fail = () =>
      start.usgs.mock.calls
        .at(-1)![0]
        .onStatus({ kind: "failing", retryAt: Date.now() + 5000, reason: "offline" });
    fail();
    feed.retry("usgs");
    feed.retry("usgs");
    expect(start.usgs).toHaveBeenCalledTimes(2);
    expect(start.emsc).toHaveBeenCalledTimes(1);
    expect(feed.snapshot().statuses.usgs.kind).toBe("idle");
    fail();
    feed.showArchive({ from: 0, to: 86400000 }, []);
    feed.retry("usgs");
    expect(start.usgs).toHaveBeenCalledTimes(2);
    feed.stop();
  } finally {
    vi.unstubAllGlobals();
  }
});
