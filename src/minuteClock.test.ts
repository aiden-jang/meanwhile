import { afterEach, expect, it, vi } from "vitest";
import { watchMinute } from "./minuteClock";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("aligns to the minute, pauses in background and resumes just one timer on return", () => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 11, 31, 23, 59, 58));
  const page = Object.assign(new EventTarget(), { hidden: false });
  const tab = Object.assign(new EventTarget(), { setTimeout });
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", tab);
  const tick = vi.fn();
  const stop = watchMinute(tick);
  expect(tick).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1999);
  expect(tick).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1);
  expect(tick).toHaveBeenLastCalledWith(Date.UTC(2027, 0, 1));
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(3610000);
  expect(tick).toHaveBeenCalledTimes(2);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  tab.dispatchEvent(new Event("pageshow"));
  expect(tick).toHaveBeenLastCalledWith(Date.now());
  expect(vi.getTimerCount()).toBe(1);
  stop();
  tick.mockClear();
  page.dispatchEvent(new Event("visibilitychange"));
  tab.dispatchEvent(new Event("pageshow"));
  expect(vi.getTimerCount()).toBe(0);
  expect(tick).not.toHaveBeenCalled();
});
