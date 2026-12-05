import { afterEach, expect, it, vi } from "vitest";
import { rain } from "./rain";

afterEach(() => vi.useRealTimers());

it("keeps an explicitly selected estimate when it rolls out of the recent window", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-22T16:45:00Z"));
  const request = new AbortController();
  const held = Date.parse("2026-11-19T16:30:00Z");
  const current = await rain.load("", request.signal);
  const restored = await rain.load("", request.signal, held);
  expect(current.frames.some(({ at }) => at === held)).toBe(false);
  const frame = restored.frames.find(({ at }) => at === held);
  expect(new URL(frame!.raster!.url).searchParams.get("TIME")).toBe("2026-11-19T16:30:00Z");
});

it("loads thirteen registered half-hour California storm scans and preserves an unresolved coastal pixel", async () => {
  const archive = await rain.load("california-2023", new AbortController().signal);
  const first = Date.UTC(2023, 0, 5);
  expect(archive.frames.map((frame) => frame.at)).toEqual(
    Array.from({ length: 13 }, (_, index) => first + index * 1_800_000),
  );
  expect(new Set(archive.frames.map((frame) => frame.raster?.url)).size).toBe(13);
  expect(archive.frames.every((frame) => frame.raster?.bounds === archive.frames[0]?.raster?.bounds)).toBe(
    true,
  );
  expect(archive.frames[2]?.measurements?.[0]?.value).toBe("≈ 10.6–11.2 mm/h");
  expect(archive.frames[7]?.measurements?.[0]?.value).toBe("Below threshold or unavailable");
});
