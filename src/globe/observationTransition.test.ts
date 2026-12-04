import { expect, test, vi } from "vitest";
import { newObservationPlace } from "./observationTransition";
import { Mesh, type MeshBasicMaterial } from "three";
import { createObservationLayer } from "./observationLayer";
import { createObservationArrival } from "./observationArrival";
import type { ObservationView } from "../app/observations/types";
import type { Controls } from "./controls";

const view = (): ObservationView => ({
  kind: "observation",
  cameraKey: "ice",
  frame: { at: 1 },
  image: null,
  target: { lon: 0, lat: 70, zoom: 1.5 },
});
test("equivalent target objects and wrapped longitudes retain the reveal", () => {
  const a = view(),
    b = view();
  expect(newObservationPlace(a, b)).toBe(false);
  b.target.lon = 360;
  expect(newObservationPlace(a, b)).toBe(false);
  b.target.lon = -720;
  expect(newObservationPlace(a, b)).toBe(false);
  b.target.lat = 60;
  expect(newObservationPlace(a, b)).toBe(true);
  expect(newObservationPlace({ ...a, cameraKey: "ozone" }, a)).toBe(true);
});
test("a same-place frame update does not restart an arrived camera", () => {
  const arrive = vi.fn();
  const controls = {
    state: () => ({ lon: 0, lat: 70, zoom: 1.5 }),
    guidance: { following: () => true },
    framingReady: () => true,
    project: () => null,
  } as unknown as Controls;
  const arrival = createObservationArrival(controls, { clientWidth: 1000 } as HTMLCanvasElement);
  arrival.set({ ...view(), arrive });
  arrival.step(1 / 60, false);
  expect(arrive).toHaveBeenCalledTimes(1);
  arrival.set({ ...view(), arrive });
  arrival.step(1 / 60, false);
  expect(arrive).toHaveBeenCalledTimes(1);
  expect(arrival.ready()).toBe(true);
});

test("a new camera on the same surface keeps the displayed opacity; new surfaces still arrive", () => {
  const layer = createObservationLayer({ value: 0 });
  const raster = layer.object.children.find(
    (object) => object instanceof Mesh && object.renderOrder === 4,
  ) as Mesh;
  const material = raster.material as MeshBasicMaterial;
  const parent = { ...view(), surfaceKey: "ridgecrest" };
  const chapter = { ...parent, cameraKey: "field", target: { ...parent.target, lon: -117.5 } };
  try {
    layer.set(parent);
    layer.step(0.4, false);
    const partial = material.opacity;
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(0.88);
    expect(newObservationPlace(chapter, parent)).toBe(true);
    layer.set(chapter);
    layer.step(0, false);
    expect(material.opacity).toBe(partial);
    layer.step(2, false);
    layer.set(parent);
    layer.step(0, false);
    expect(material.opacity).toBeCloseTo(0.88);
    layer.set({ ...chapter, surfaceKey: "kilauea" });
    layer.step(0, false);
    expect(material.opacity).toBe(0);
    layer.step(2, false);
    layer.set(view());
    layer.step(0, false);
    expect(material.opacity).toBe(0);
  } finally {
    layer.dispose();
  }
});
