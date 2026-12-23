import { afterEach, expect, it, vi } from "vitest";
import {
  holdReadingLocation,
  readingLocationHeld,
  subscribeViewLocation,
  temporaryViewLocation,
} from "./viewLocation";

afterEach(() => vi.unstubAllGlobals());

function browser() {
  const address = new URL("https://example.org/?visit=home");
  const state = { observatory: { id: 7 } };
  const replaceState = vi.fn((next: unknown, _: string, path: string) => {
    expect(next).toBe(state);
    address.href = new URL(path, address).href;
  });
  vi.stubGlobal("history", { state, replaceState });
  vi.stubGlobal("location", address);
  vi.stubGlobal("window", new EventTarget());
  return { address, replaceState };
}

it("publishes a temporary address once per choice and restores the entry with its state", () => {
  const { address, replaceState } = browser();
  const changed = vi.fn();
  const stop = subscribeViewLocation(changed);
  const plan = temporaryViewLocation();
  expect(readingLocationHeld()).toBe(true);
  const path = "/share/tonight/london/#night=2026-12-23";
  plan.show(path);
  plan.show(path);
  expect(address.href).toBe("https://example.org" + path);
  expect(changed).toHaveBeenCalledTimes(1);
  plan.show(path + "&sight=moon");
  expect(address.hash).toBe("#night=2026-12-23&sight=moon");
  plan.close();
  plan.close();
  plan.show(path);
  expect(address.href).toBe("https://example.org/?visit=home");
  expect(changed).toHaveBeenCalledTimes(3);
  expect(replaceState).toHaveBeenCalledTimes(3);
  expect(readingLocationHeld()).toBe(false);
  stop();
});

it.each(["/#story=ocean", "/share/tonight/paris/#night=2026-12-27"])(
  "leaves a new visitor address alone and releases only its own hold for %s",
  (next) => {
    const { address, replaceState } = browser();
    const release = holdReadingLocation();
    const plan = temporaryViewLocation();
    plan.show("/share/tonight/paris/#night=2026-12-26");
    address.href = new URL(next, address).href;
    plan.show("/share/tonight/seoul/");
    plan.close();
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(address.href).toBe("https://example.org" + next);
    expect(readingLocationHeld()).toBe(true);
    release();
    expect(readingLocationHeld()).toBe(false);
  },
);
