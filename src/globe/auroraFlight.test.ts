import { PerspectiveCamera } from "three";
import { describe, expect, it, vi } from "vitest";
import { createAuroraFlight, frameAurora } from "./auroraFlight";
import { createControls } from "./controls";
import type { AuroraRun } from "../sources/auroraRoute";

describe("aurora flight framing", () => {
  it("banks toward the oval, sweeps the veil, and settles back to the geographic camera", () => {
    const camera = new PerspectiveCamera();
    camera.position.set(0, 0, 3.2);
    const before = camera.position.clone();
    const flight = createAuroraFlight(camera);
    flight.set(1);
    expect(flight.sweep()).toBe(0);
    expect(flight.step(1.2, false)).toBe(true);
    flight.apply();
    expect(camera.position.length()).toBeLessThan(before.length());
    expect(flight.sweep()).toBeGreaterThan(0);
    expect(flight.sweep()).toBeLessThan(1);
    expect(flight.step(3, false)).toBe(false);
    camera.position.copy(before);
    flight.apply();
    expect(camera.position.equals(before)).toBe(true);
    expect(flight.sweep()).toBe(1);
  });

  it("settles an interrupted southern shot and shows the whole veil immediately under reduced motion", () => {
    const flight = createAuroraFlight(new PerspectiveCamera());
    flight.set(-1);
    flight.step(1.1, false);
    flight.interrupt();
    expect(flight.sweep()).toBe(1);
    expect(flight.step(0.01, false)).toBe(true);
    expect(flight.step(0.5, false)).toBe(false);
    flight.set(-1);
    expect(flight.step(0, true)).toBe(false);
    expect(flight.ready()).toBe(true);
    expect(flight.sweep()).toBe(1);
    flight.set(null);
    expect(flight.sweep()).toBe(0);
  });
});

it.each([1, -1] as const)(
  "a held forecast frames the correct pole before replay for hemisphere %i",
  (hemisphere) => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    try {
      const controls = createControls(
        new PerspectiveCamera(32, 1),
        { clientHeight: 844, clientWidth: 390 } as HTMLCanvasElement,
        { lon: -74, lat: 40 },
        32,
      );
      const focus = { lon: 270, lat: 65 * hemisphere, probability: 30 };
      const run: AuroraRun = {
        held: true,
        route: { hemisphere, focus, oval: [focus] },
        forecast: {} as AuroraRun["forecast"],
      };
      frameAurora(controls, run, null, true);
      controls.enter();
      const pole = { lon: 270, lat: 75 * hemisphere, zoom: 1.18 };
      expect(controls.state()).toEqual(pole);
      expect(controls.auroraSweep()).toBe(1);
      const saved = { ...run, pose: { lon: 15, lat: 60 * hemisphere, zoom: 1.4 } };
      frameAurora(controls, saved, run, true);
      expect(controls.state()).toEqual(saved.pose);
      frameAurora(controls, { forecast: run.forecast, route: { ...run.route } }, saved, true);
      expect(controls.auroraSweep()).toBe(0);
      for (let i = 0; i < 240; i++) controls.step(1 / 60);
      expect(controls.state()).toEqual(pole);
      expect(controls.auroraSweep()).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);
