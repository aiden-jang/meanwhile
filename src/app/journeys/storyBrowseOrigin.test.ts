import { afterEach, expect, it, vi } from "vitest";
import { captureBrowseOrigin, returnsThroughWorld, returnThroughWorld } from "./storyBrowseOrigin";
import type { ObservatoryProps } from "../observatoryProps";

afterEach(() => vi.unstubAllGlobals());

it.each(["related-story-mokapu-pin", "related-story-oahu-buoy"])(
  "consumes the coastal reading and then the harbor entry when opened from %s",
  (trigger) => {
    const browser = {
      state: { observatory: { session: "visit", id: 4, index: 4 } },
      go: vi.fn((delta: number) => {
        browser.state.observatory.index += delta;
      }),
      back: vi.fn(),
    };
    vi.stubGlobal("history", browser);
    vi.stubGlobal("document", { getElementById: () => null });
    const camera = { lon: -157.94, lat: 21.48, zoom: 2.5 };
    const props = {
      explorer: { read: () => camera, flat: true },
      views: {
        landing: false,
        observing: false,
        browser: { pane: "layers" },
        navigation: { capture: () => ({}) },
        visitCheckpoint: { current: vi.fn() },
      },
    } as unknown as ObservatoryProps;
    const harbor = captureBrowseOrigin(props, "world-honolulu-harbor", null, null, null)!;
    browser.state.observatory = { session: "visit", id: 5, index: 5 };
    const buoy = captureBrowseOrigin(props, trigger, "tide", harbor, null)!;
    browser.state.observatory = { session: "visit", id: 6, index: 6 };
    expect(returnsThroughWorld(buoy.trigger, trigger)).toBe(true);
    expect(returnsThroughWorld(harbor.trigger, "world-honolulu-harbor")).toBe(true);
    returnThroughWorld(props, "swell", buoy);
    expect(browser.state.observatory.index).toBe(5);
    returnThroughWorld(props, "tide", harbor);
    expect(browser.state.observatory.index).toBe(4);
    expect(browser.back).not.toHaveBeenCalled();
  },
);
