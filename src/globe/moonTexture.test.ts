import { expect, test, vi } from "vitest";
import { Texture, TextureLoader, type ShaderMaterial } from "three";
import type { ObservationView } from "../app/observations/types";
import { createMoon } from "./moon";
import { createObservationMoon } from "./observationMoon";

test("a late Moon map cannot wake or replace the next local sky", () => {
  const ready: (() => void)[] = [];
  const load = vi.spyOn(TextureLoader.prototype, "load").mockImplementation((_url, onLoad) => {
    const texture = new Texture({} as HTMLImageElement);
    ready.push(() => onLoad?.(texture));
    return texture;
  });
  const canvas = {
    clientWidth: 360,
    clientHeight: 800,
    closest: () => ({ querySelector: () => ({ offsetWidth: 50 }) }),
  } as unknown as HTMLCanvasElement;
  const wake = vi.fn();
  const moon = createMoon(canvas, wake);
  const { uSurface, uTextured } = (moon.object.material as ShaderMaterial).uniforms;
  try {
    moon.setOpacity(1, 3);
    moon.setOpacity(1, 4);
    expect(load).toHaveBeenCalledTimes(1);
    const first = load.mock.results[0]!.value;
    const released = vi.spyOn(first, "dispose");
    moon.setOpacity(1, 0);
    expect(released).toHaveBeenCalledTimes(1);
    moon.setOpacity(1, 2);
    ready[0]!();
    expect(wake).not.toHaveBeenCalled();
    expect(uSurface!.value).toBeNull();
    ready[1]!();
    expect(wake).toHaveBeenCalledTimes(1);
    expect(uSurface!.value).toBe(load.mock.results[1]!.value);
    expect(uTextured!.value).toBe(true);
    const reloaded = vi.spyOn(uSurface!.value, "dispose");
    moon.setOpacity(1, 0);
    expect(reloaded).toHaveBeenCalledTimes(1);
    expect(uSurface!.value).toBeNull();
    expect(uTextured!.value).toBe(false);
  } finally {
    moon.dispose();
    load.mockRestore();
  }
});

const view = (): ObservationView => ({
  kind: "observation",
  cameraKey: "ice",
  frame: { at: 1 },
  image: null,
  target: { lon: 0, lat: 70, zoom: 1.5 },
});

test("the eclipse reuses its lunar map while playing and releases it when the story leaves", () => {
  const moon = createObservationMoon({ value: 0 });
  const { map, imageReady } = moon.object.material.uniforms;
  const eclipse = view();
  eclipse.moonImage = {} as HTMLImageElement;
  eclipse.frame.orbit = {
    focus: [0, 0, 0],
    distance: 65,
    eclipse: {
      moon: { lon: 0, lat: 0, lift: 59 },
      radius: 0.27,
      sun: { lon: 180, lat: 0 },
      sunDistance: 23480,
    },
  };
  moon.set(eclipse);
  const first = map!.value;
  const released = vi.spyOn(first, "dispose");
  moon.set({ ...eclipse, frame: { ...eclipse.frame, at: 2 } });
  expect(map!.value).toBe(first);
  expect(released).not.toHaveBeenCalled();
  moon.set(view());
  moon.set(null);
  expect(released).toHaveBeenCalledTimes(1);
  expect(map!.value).toBeNull();
  expect(imageReady!.value).toBe(false);
  moon.set(eclipse);
  expect(map!.value).not.toBe(first);
  expect(map!.value.image).toBe(eclipse.moonImage);
  expect(imageReady!.value).toBe(true);
  const reloaded = vi.spyOn(map!.value, "dispose");
  moon.dispose();
  expect(reloaded).toHaveBeenCalledTimes(1);
});
