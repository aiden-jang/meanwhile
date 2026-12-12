import { afterEach, expect, it, vi } from "vitest";
import { PerspectiveCamera } from "three";
import { flyToEvent } from "../app/useGlobeCamera";
import { createFlightTarget } from "./cameraTarget";
import { createControls } from "./controls";
import { cameraDestination, cameraRigTarget, eventPose } from "./cameraFlight";

afterEach(() => vi.unstubAllGlobals());

function camera(reduced = false) {
  const media = { matches: reduced };
  const keys = Object.assign(new EventTarget(), { matchMedia: () => media });
  vi.stubGlobal("window", keys);
  vi.stubGlobal("document", { activeElement: null });
  const surface = Object.assign(new EventTarget(), {
    clientHeight: 600,
    clientWidth: 800,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
  });
  const controls = createControls(
    new PerspectiveCamera(45, 4 / 3),
    surface as unknown as HTMLCanvasElement,
    { lon: 160, lat: 15 },
    45,
  );
  const reveal = vi.fn();
  const fly = createFlightTarget(controls, vi.fn(), reveal);
  return { controls, fly, reveal, media, surface, keys };
}

it("takes the short route across the dateline, directly zooming into a nearby report", () => {
  const from = { lon: 179, lat: 15, zoom: 1 };
  const to = { lon: -177, lat: 17, zoom: 2 };
  const target = cameraDestination(from, to, "event");
  const half = eventPose(target, target.event!.duration / 2, (z) => z);
  expect(half.lon).toBeCloseTo(181);
  expect(half.lat).toBeCloseTo(16);
  expect(half.zoom).toBeCloseTo(Math.sqrt(2));
  expect(cameraRigTarget(target, half).bank).toBe(0);
  expect(eventPose(target, 1, (z) => z)).toEqual(to);
});

it("widens the field during a long turn while keeping ordinary and authored routes distinct", () => {
  const from = { lon: 160, lat: 15, zoom: 12 };
  const to = { lon: 35, lat: 32, zoom: 3 };
  const event = cameraDestination(from, to, "event");
  const half = eventPose(event, event.event!.duration / 2, (z) => z);
  expect(half.zoom).toBeLessThan(1.1);
  expect(cameraRigTarget(event, half).bank).toBeLessThan(0);
  expect(cameraDestination(from, to, false).arc).toBeDefined();
  expect(cameraDestination(from, to, true).crossing).toBeDefined();
});

it.each([0, 1])("arrives at the same event on slow and fast displays at projection %s", (projection) => {
  const to = { lon: 15, lat: 20, zoom: 2.2 };
  for (const dt of [1 / 120, 1 / 60, 1 / 5]) {
    const { controls, fly, reveal } = camera();
    controls.setMorph(projection);
    flyToEvent(fly, to, to.zoom);
    for (let t = 0; t < 2; t += dt) controls.step(dt);
    expect(controls.state()).toEqual(to);
    expect(controls.step(dt)).toBe(false);
    expect(reveal).not.toHaveBeenCalled();
  }
});

it("applies panel clearance with reduced motion and settles a pending flight if motion is disabled", () => {
  const { controls, fly, media } = camera(true);
  const to = { lon: 15, lat: 20, zoom: 1.8 };
  const lift = controls.degForPx(40, to.zoom);
  flyToEvent(fly, to, to.zoom, 40);
  expect(controls.state()).toEqual({ ...to, lat: to.lat - lift });
  expect(controls.step(0.01)).toBe(false);
  media.matches = false;
  flyToEvent(fly, { lon: 125, lat: 45 }, 2);
  controls.step(0.1);
  media.matches = true;
  expect(controls.step(0.01)).toBe(false);
  expect(controls.state()).toEqual({ lon: 125, lat: 45, zoom: 2 });
});

it.each(["grab", "key", "wheel"])("interrupts the flight at the displayed framing on %s", (input) => {
  const { controls, fly, surface, keys } = camera();
  const detach = controls.attach(() => {});
  flyToEvent(fly, { lon: 10, lat: 30 }, 3);
  controls.step(0.2);
  controls.apply();
  const at = controls.state();
  expect(at.lon).toBeGreaterThan(80);
  if (input === "key") keys.dispatchEvent(Object.assign(new Event("keydown"), { key: "ArrowRight" }));
  if (input === "grab")
    surface.dispatchEvent(
      Object.assign(new Event("pointerdown"), { button: 0, pointerId: 1, clientX: 400, clientY: 300 }),
    );
  if (input === "wheel")
    surface.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: -100, clientX: 400, clientY: 300 }));
  for (let t = 0; t < 2; t += 1 / 60) controls.step(1 / 60);
  expect(controls.state().lon).toBeCloseTo(at.lon + (input === "key" ? 8 : 0));
  if (input === "wheel") expect(controls.state().zoom).toBeGreaterThan(at.zoom);
  else expect(controls.state().zoom).toBe(at.zoom);
  detach();
});
