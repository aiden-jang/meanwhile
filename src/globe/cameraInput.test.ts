import { afterEach, expect, test, vi } from "vitest";
import { PerspectiveCamera } from "three";
import { createControls } from "./controls";
import { attachCameraInput } from "./cameraInput";
import type { ScrubDepth } from "./descentInput";

afterEach(() => vi.unstubAllGlobals());

function orbit() {
  let now = 0;
  const motion = { matches: false };
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("window", Object.assign(new EventTarget(), { matchMedia: () => motion }));
  const surface = Object.assign(new EventTarget(), {
    clientWidth: 1000,
    clientHeight: 625,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 625 }),
  });
  const camera = new PerspectiveCamera(32, 1.6);
  const controls = createControls(camera, surface as unknown as HTMLCanvasElement, { lon: 0, lat: 0 }, 32);
  controls.setFit(4, 4);
  const detach = controls.attach(() => {});
  const pointer = (type: string, id: number, x: number) => {
    now += 20;
    surface.dispatchEvent(
      Object.assign(new Event(type), { button: 0, pointerId: id, clientX: x, clientY: 312.5 }),
    );
  };
  return { controls, camera, pointer, detach, motion };
}

test("a finger resuming orbit after a pinch owns both the displayed pose and the throw direction", () => {
  const { pointer, controls, detach } = orbit();
  pointer("pointerdown", 1, 420);
  pointer("pointerdown", 2, 580);
  pointer("pointermove", 2, 640);
  controls.step(0.05);
  pointer("pointerup", 2, 640);
  const pinched = controls.state();
  pointer("pointermove", 1, 430);
  const dragged = controls.state();
  expect(dragged.lon).toBeLessThan(pinched.lon);
  controls.step(0.05);
  expect(controls.state()).toEqual(dragged);
  pointer("pointerup", 1, 430);
  controls.step(0.05);
  expect(controls.state().lon).toBeLessThan(dragged.lon);
  detach();
});

test("a flick covers the same angle after 400ms at different display rates and stops for reduced motion", () => {
  const coast = (hz: number) => {
    const { pointer, controls, motion, detach } = orbit();
    pointer("pointerdown", 1, 500);
    pointer("pointermove", 1, 530);
    pointer("pointerup", 1, 530);
    const start = controls.state().lon;
    for (let frame = 0; frame < hz * 0.4; frame++) controls.step(1 / hz);
    const end = controls.state().lon;
    motion.matches = true;
    controls.step(1 / hz);
    expect.soft(controls.state().lon).toBe(end);
    detach();
    return start - end;
  };
  const fast = coast(120);
  expect(fast).toBeGreaterThan(40);
  expect(coast(15)).toBeCloseTo(fast, 6);
});

test("a close flight settles within a pixel of its destination before locking on", () => {
  const { controls, camera, detach } = orbit();
  controls.setView({ lon: 0, lat: 0, zoom: 12 });
  camera.zoom = controls.magnification();
  camera.updateProjectionMatrix();
  controls.flyTo(8, 0, 12);
  let previousOffset = Infinity;
  for (let frame = 0; frame < 120; frame++) {
    controls.step(1 / 60);
    controls.apply();
    if (controls.state().lon === 8) break;
    previousOffset = Math.abs(controls.project(8, 0)!.x - 500);
  }
  expect(controls.state().lon).toBe(8);
  expect(previousOffset).toBeLessThan(1);
  detach();
});

test("descent gestures share the canvas with orbit and pinch, then release it to Explore", () => {
  vi.stubGlobal("window", new EventTarget());
  const surface = Object.assign(new EventTarget(), { clientHeight: 800 });
  const scrub = vi.fn<ScrubDepth>();
  let owner: ScrubDepth | null = scrub;
  const drag = vi.fn(),
    zoom = vi.fn(),
    begin = vi.fn();
  const detach = attachCameraInput(surface as unknown as HTMLCanvasElement, {
    depthScrub: () => owner,
    blocked: () => false,
    drag,
    zoom,
    begin,
    grab: vi.fn(),
    release: vi.fn(),
    nudge: vi.fn(),
    reset: vi.fn(),
    change: vi.fn(),
  });
  const wheel = (deltaY: number, mode = 0, deltaX = 0, ctrlKey = false) => {
    const event = Object.assign(new Event("wheel", { cancelable: true }), {
      deltaY,
      deltaX,
      deltaMode: mode,
      ctrlKey,
      clientX: 200,
      clientY: 250,
    });
    surface.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(wheel(0.5)).toBe(true);
  expect(wheel(-3, 1)).toBe(true);
  expect(wheel(1, 2)).toBe(true);
  expect(scrub.mock.calls).toEqual([
    [0.5 / (800 * 1.65), "wheel"],
    [-48 / (800 * 1.65), "wheel"],
    [1 / 1.65, "wheel"],
  ]);
  expect(wheel(1, 0, 40)).toBe(false);
  expect(zoom).not.toHaveBeenCalled();
  wheel(-12, 0, 0, true);
  expect(zoom).toHaveBeenCalledOnce();
  expect(scrub).toHaveBeenCalledTimes(3);

  const pointer = (type: string, id: number, x: number, y: number) =>
    surface.dispatchEvent(
      Object.assign(new Event(type), { button: 0, pointerId: id, clientX: x, clientY: y }),
    );
  pointer("pointerdown", 1, 100, 100);
  pointer("pointermove", 1, 101, 104);
  pointer("pointermove", 1, 101, 126);
  expect(scrub).toHaveBeenLastCalledWith(26 / (800 * 0.65), "drag");
  expect(begin).not.toHaveBeenCalled();
  expect(drag).not.toHaveBeenCalled();
  pointer("pointerdown", 2, 201, 126);
  pointer("pointermove", 2, 251, 126);
  expect(zoom).toHaveBeenLastCalledWith(1.5, 176, 126);
  expect(scrub).toHaveBeenCalledTimes(4);
  pointer("pointerup", 2, 251, 126);
  pointer("pointerup", 1, 101, 126);
  pointer("pointerdown", 1, 100, 100);
  pointer("pointermove", 1, 125, 102);
  pointer("pointermove", 1, 126, 125);
  pointer("pointerup", 1, 126, 125);
  expect(drag).toHaveBeenCalledTimes(2);
  expect(scrub).toHaveBeenCalledTimes(4);
  owner = null;
  expect(wheel(-120)).toBe(true);
  expect(zoom).toHaveBeenCalledTimes(3);
  expect(wheel(-240)).toBe(true);
  expect(zoom.mock.lastCall![0]).toBeCloseTo(Math.exp(0.264), 6);
  expect(wheel(1200)).toBe(true);
  expect(zoom.mock.lastCall![0]).toBeCloseTo(Math.exp(-1.32), 6);
  expect(scrub).toHaveBeenCalledTimes(4);
  detach();
});

test("dragging at maximum zoom stays finite throughout the globe-to-map transition", () => {
  vi.stubGlobal("window", {
    matchMedia: () => ({ matches: true }),
    addEventListener() {},
    removeEventListener() {},
  });
  const surface = Object.assign(new EventTarget(), {
    clientWidth: 1000,
    clientHeight: 625,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 625 }),
  });
  for (const morph of [0, 0.1, 0.35, 0.49, 0.51, 0.8, 1]) {
    const camera = new PerspectiveCamera(32, 1.6);
    const controls = createControls(
      camera,
      surface as unknown as HTMLCanvasElement,
      { lon: 30, lat: 20 },
      32,
    );
    controls.setFit(4, 4);
    controls.flyTo(30, 20, 12);
    controls.setMorph(morph);
    const detach = controls.attach(() => {});
    for (const [type, x, y] of [
      ["pointerdown", 700, 250],
      ["pointermove", 710, 254],
      ["pointerup", 710, 254],
    ] as const)
      surface.dispatchEvent(
        Object.assign(new Event(type), { button: 0, pointerId: 1, clientX: x, clientY: y }),
      );
    const after = controls.state();
    expect(Object.values(after).every(Number.isFinite), `camera at morph ${morph}`).toBe(true);
    expect(after.lon).toBeLessThan(30);
    expect(after.lat).toBeGreaterThan(20);
    expect(after.zoom).toBe(12);
    detach();
  }
});

test("successive wheel events keep the same map point anchored while the camera eases", () => {
  const preference = { matches: true };
  vi.stubGlobal("window", {
    matchMedia: () => preference,
    addEventListener() {},
    removeEventListener() {},
  });
  const surface = Object.assign(new EventTarget(), {
    clientWidth: 1000,
    clientHeight: 625,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 625 }),
  });
  const camera = new PerspectiveCamera(32, 1.6);
  const controls = createControls(camera, surface as unknown as HTMLCanvasElement, { lon: 0, lat: 30 }, 32);
  controls.setFit(4, 4);
  controls.setMorph(1);
  controls.flyTo(0, 30, 1);
  controls.apply();
  const anchor = controls.pick(700, 250)!;
  const detach = controls.attach(() => {});
  preference.matches = false;
  for (let i = 0; i < 16; i++) {
    surface.dispatchEvent(
      Object.assign(new Event("wheel", { cancelable: true }), {
        deltaY: -25,
        clientX: 700,
        clientY: 250,
      }),
    );
    controls.step(1 / 120);
    controls.apply();
  }
  for (let i = 0; i < 600; i++) {
    controls.step(1 / 60);
    controls.apply();
  }
  const result = controls.project(anchor.lon, anchor.lat)!;
  expect(result.x).toBeCloseTo(700, 1);
  expect(result.y).toBeCloseTo(250, 1);
  expect(controls.state().zoom).toBeCloseTo(2.78, 2);
  detach();
});

test.each([0, 1000])("drag momentum starts only on a fresh release after %i ms", (hold) => {
  let now = 0;
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("window", Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) }));
  const surface = Object.assign(new EventTarget(), {
    clientWidth: 390,
    clientHeight: 844,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  });
  const controls = createControls(
    new PerspectiveCamera(32, 390 / 844),
    surface as unknown as HTMLCanvasElement,
    { lon: 30, lat: 20 },
    32,
  );
  controls.setFit(4, 4);
  const detach = controls.attach(() => {});
  const pointer = (type: string, x: number) =>
    surface.dispatchEvent(
      Object.assign(new Event(type), { button: 0, pointerId: 1, clientX: x, clientY: 422 }),
    );
  pointer("pointerdown", 195);
  now += 20;
  pointer("pointermove", 225);
  const dragged = controls.state();
  expect(dragged.lon).toBeLessThan(30);
  controls.step(0.016);
  expect(controls.state()).toEqual(dragged);
  now += hold;
  pointer("pointerup", 225);
  controls.step(0.016);
  if (hold) expect(controls.state()).toEqual(dragged);
  else expect(controls.state().lon).toBeLessThan(dragged.lon);
  detach();
});
