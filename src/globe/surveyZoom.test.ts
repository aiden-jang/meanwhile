import { afterEach, expect, it, vi } from "vitest";
import type { ObservationView } from "../app/observations/types";
import { createSurveyZoom } from "./surveyZoom";

afterEach(() => vi.unstubAllGlobals());

it("keeps live map scale while the survey camera travels to its final framing", () => {
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  let live = true;
  const controls = {
    magnification: () => (live ? 5.3 : 1),
    setLayerProjection: (value: boolean) => {
      live = value;
    },
    setLocalSurveyProjection: () => {},
  };
  const view: ObservationView = {
    kind: "observation",
    target: { lon: -96.8, lat: 35.2, zoom: 2.15 },
    image: null,
    frame: { at: 0 },
    fromLiveLayers: true,
    lens: { globe: 2.45, map: 5.25 },
  };
  const lens = createSurveyZoom();
  lens.setProjection(controls, view, false);
  lens.set(view, null);
  expect(lens.magnification(1, 1.6) * controls.magnification()).toBeCloseTo(5.3);
  lens.step(0.2, 0.2, false, false, false);
  const moving = lens.magnification(1, 1.6);
  expect(moving).toBeGreaterThan(5.25);
  expect(moving).toBeLessThan(5.3);
  lens.step(1, 1, false, true, false);
  expect(lens.magnification(1, 1.6)).toBeCloseTo(5.25);
  lens.setProjection(controls, null, true);
  lens.set(null, view);
  expect(lens.magnification(1, 1.6) * controls.magnification()).toBeCloseTo(5.25);
  lens.step(1, 1, false, false, false);
  expect(lens.magnification(1, 1.6) * controls.magnification()).toBeCloseTo(5.3);
  lens.dispose();
});
