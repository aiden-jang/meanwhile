import { afterEach, describe, expect, it, vi } from "vitest";
import { PerspectiveCamera } from "three";
import { createControls } from "./controls";
import { animationDelta } from "./animation";
import { advanceCameraSpring, cameraDestination } from "./cameraFlight";

afterEach(() => vi.unstubAllGlobals());

describe("camera motion on slow displays", () => {
  it.each([-179, -40])("follows one path across the seam to %i° through uneven frames", (lon) => {
    const travel = (frames: number[]) => {
      const at = { lon: 175, lat: 10, zoom: 1.5 };
      const velocity = { lon: 0, lat: 0, zoom: 0 };
      const target = cameraDestination(at, { lon, lat: 25, zoom: 2.4 }, false);
      for (const dt of frames) advanceCameraSpring(at, velocity, target, dt, (zoom) => zoom);
      expect(at.lon).toBeGreaterThan(175);
      return at;
    };
    const reference = travel([0.2]);
    const uneven = travel([0.007, 0.013, 0.09, 0.025, 0.065]);
    expect(uneven.lon).toBeCloseTo(reference.lon, 8);
    expect(uneven.lat).toBeCloseTo(reference.lat, 8);
    expect(uneven.zoom).toBeCloseTo(reference.zoom, 8);
  });
  function flight(frameSeconds: number) {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const controls = createControls(new PerspectiveCamera(), {} as HTMLCanvasElement, { lon: 0, lat: 0 }, 45);
    controls.flyTo(100, 40, 2);
    for (let elapsed = 0; elapsed < 2; elapsed += frameSeconds) controls.step(animationDelta(frameSeconds));
    return controls.state();
  }

  it("reaches the same destination at 5 fps and 60 fps", () => {
    const smooth = flight(1 / 60);
    const slow = flight(1 / 5);
    expect(slow.lon).toBeCloseTo(smooth.lon, 2);
    expect(slow.lat).toBeCloseTo(smooth.lat, 2);
    expect(slow.zoom).toBeCloseTo(smooth.zoom, 2);
    expect(slow.lon).toBeCloseTo(100, 2);
  });

  it("steering interrupts arrival at the displayed pose", () => {
    const listeners = new Map<string, (event: unknown) => void>();
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
      addEventListener: (type: string, callback: (event: unknown) => void) => listeners.set(type, callback),
      removeEventListener: () => {},
    });
    vi.stubGlobal("document", { activeElement: null });
    const canvas = {
      clientWidth: 800,
      clientHeight: 600,
      addEventListener: (type: string, callback: (event: unknown) => void) => listeners.set(type, callback),
      removeEventListener: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    } as unknown as HTMLCanvasElement;
    const controls = createControls(new PerspectiveCamera(), canvas, { lon: 145, lat: 12 }, 45);
    controls.enter();
    const from = controls.state();
    const detach = controls.attach(() => {});
    listeners.get("wheel")!({ deltaY: -100, clientX: 400, clientY: 300, preventDefault: () => {} });
    for (let i = 0; i < 180; i++) controls.step(1 / 60);
    expect(controls.state().zoom).toBeGreaterThan(from.zoom);
    expect(Math.abs(controls.state().lon - from.lon)).toBeLessThan(1);
    controls.flyTo(145, 12, 1);
    controls.enter();
    const beforeKey = controls.state();
    listeners.get("keydown")!({ key: "ArrowRight", preventDefault: () => {} });
    for (let i = 0; i < 180; i++) controls.step(1 / 60);
    expect(controls.state().lon).toBe(beforeKey.lon + 8);
    detach();
  });

  it.each([1 / 60, 1 / 5])(
    "unfolding keeps the arrival destination without a jump at %fs per frame",
    (dt) => {
      vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
      const controls = createControls(
        new PerspectiveCamera(),
        { clientWidth: 800, clientHeight: 600 } as HTMLCanvasElement,
        { lon: 0, lat: 0 },
        45,
      );
      const destination = { lon: -122.42, lat: 37.77, zoom: 1.6 };
      controls.flyTo(destination.lon, destination.lat, destination.zoom);
      controls.enter();
      for (let elapsed = 0; elapsed < 0.4; elapsed += dt) controls.step(dt);
      const displayed = controls.state();
      expect(displayed).not.toEqual(destination);
      controls.setMorph(0.25);
      expect(controls.state()).toEqual(displayed);
      for (let elapsed = 0; elapsed < 3; elapsed += dt) {
        controls.setMorph(Math.min(1, 0.25 + elapsed));
        controls.step(dt);
      }
      expect(controls.state()).toEqual(destination);
      expect(controls.step(dt)).toBe(false);
    },
  );

  it("bounds a resumed tab's first step without destabilizing the flight", () => {
    expect(animationDelta(30)).toBe(0.25);
    const state = flight(0.25);
    expect(state.lon).toBeCloseTo(100, 2);
    expect(state.lat).toBeCloseTo(40, 2);
    expect(state.zoom).toBeCloseTo(2, 2);
  });
});

it("eases into the landing globe without changing the saved camera or moving under reduced motion", () => {
  const media = { matches: false };
  vi.stubGlobal("window", { matchMedia: () => media });
  const camera = new PerspectiveCamera();
  const controls = createControls(
    camera,
    { clientHeight: 900, clientWidth: 1440 } as HTMLCanvasElement,
    { lon: -74, lat: 40.7 },
    32,
  );
  controls.enter("landing");
  controls.setFit(4, 4);
  const pose = controls.state();
  expect(camera.position.length()).toBeCloseTo(4.868);
  expect(controls.step(0.875)).toBe(true);
  controls.apply();
  expect(camera.position.length()).toBeCloseTo(4.1085);
  controls.step(0.875);
  controls.apply();
  expect(camera.position.length()).toBeCloseTo(4);
  expect(controls.state()).toEqual(pose);
  media.matches = true;
  controls.enter("landing");
  controls.apply();
  expect(camera.position.length()).toBeCloseTo(4);
});
