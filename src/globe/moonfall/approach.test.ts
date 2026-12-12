import { expect, test } from "vitest";
import { Vector3 } from "three";
import { approachCamera, radius, surveyAxes } from "./approach";
import { createMoonfall } from "./scene";
import { valley } from "../../sources/moonfall/apollo17";

function flight(reduced = false) {
  const texture = {} as HTMLImageElement;
  const elevations = new Int16Array(valley.rows * valley.columns);
  return createMoonfall({ moon: texture, terrain: texture, elevations }, reduced);
}

test.each([390 / 844, 1, 1440 / 900, 812 / 375])(
  "the approach keeps the near side and landing site in frame at %s",
  (aspect) => {
    const cameraAt = approachCamera();
    const center = new Vector3(0, -radius, 0);
    const face = new Vector3(radius, 0, 0).applyMatrix4(surveyAxes).add(center);
    const camera = cameraAt(aspect, 0);
    camera.updateMatrixWorld();
    const projected = face.project(camera);
    expect(projected.x).toBeCloseTo(aspect < 1 ? 0 : 0.28);
    expect(projected.y).toBeCloseTo(0.2);
    const distance = camera.position.distanceTo(center);
    for (const progress of [0.18, 0.46, 0.64, 0.8]) {
      const next = cameraAt(aspect, progress);
      next.updateMatrixWorld();
      const landing = new Vector3().project(next);
      expect(Math.abs(landing.x)).toBeLessThan(1);
      expect(Math.abs(landing.y)).toBeLessThan(1);
      expect(Math.abs(landing.z)).toBeLessThan(1);
      expect(next.position.distanceTo(center)).toBeLessThan(distance);
      expect(next.position.distanceTo(center)).toBeGreaterThan(radius);
    }
  },
);

test("the Moon can hold at orbit and land without losing the selected traverse", () => {
  const view = flight();
  view.select(1);
  view.stopAt(2);
  const initial = view.read();
  view.replay();
  expect(view.step(0.1, false)).toBe(true);
  view.toggleFlight();
  const paused = view.read();
  expect(paused.progress).toBeGreaterThan(0);
  expect(view.step(9, false)).toBe(false);
  expect(view.read()).toBe(paused);
  view.scrubFlight(460);
  expect(view.read()).toMatchObject({ progress: 460, paused: true, flying: true });
  view.toggleFlight();
  expect(view.step(1, false)).toBe(true);
  expect(view.read().progress).toBeGreaterThan(460);
  view.scrubFlight(0);
  expect(view.read().progress).toBe(0);
  view.scrubFlight(1000);
  expect(view.read()).toEqual(initial);
  view.dispose();
});

test("reduced motion skips the approach even if enabled while paused", () => {
  const view = flight(true);
  const landed = view.read();
  expect(landed).toMatchObject({ flying: false, paused: false, progress: 1000 });
  view.replay();
  view.scrubFlight(500);
  expect(view.step(0, true)).toBe(false);
  expect(view.read()).toEqual(landed);
  view.dispose();
});
