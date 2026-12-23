import { afterEach, expect, it, vi } from "vitest";
import { prepareLand } from "./prepareLand";
import { buildLand } from "./land";

vi.mock("./land", () => ({ buildLand: vi.fn(() => ({ source: "fallback" })) }));

class TestWorker {
  onerror?: (e: Event) => void;
  onmessageerror?: () => void;
  onmessage?: (e: { data: unknown }) => void;
  terminate = vi.fn();
}
function start() {
  vi.useFakeTimers();
  const worker = new TestWorker();
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        return worker;
      }
    },
  );
  return { worker, result: prepareLand() };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("keeps the transferred buffers and closes the worker without starting a second build", async () => {
  const { worker, result } = start();
  const data = { position: new Float32Array([0, 1, 0]) };
  worker.onmessage!({ data });
  await expect(result).resolves.toBe(data);
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
  expect(buildLand).not.toHaveBeenCalled();
});

it("builds on the page when a browser rejects worker creation", async () => {
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        throw Error("blocked");
      }
    },
  );
  await expect(prepareLand()).resolves.toEqual({ source: "fallback" });
  expect(buildLand).toHaveBeenCalledOnce();
});

it.each(["error", "messageerror", "timeout"])(
  "closes a worker after %s and builds the fallback exactly once",
  async (kind) => {
    const { worker, result } = start();
    if (kind === "error") {
      const e = new Event("error", { cancelable: true });
      worker.onerror!(e);
      expect(e.defaultPrevented).toBe(true);
    }
    if (kind === "messageerror") worker.onmessageerror!();
    if (kind === "timeout") vi.advanceTimersByTime(10000);
    await expect(result).resolves.toEqual({ source: "fallback" });
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    expect(buildLand).toHaveBeenCalledOnce();
  },
);
