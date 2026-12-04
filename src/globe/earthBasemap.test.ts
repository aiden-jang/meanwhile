import { expect, it } from "vitest";
import { showsSatellite, type SurfaceView } from "./earthBasemap";

const live: SurfaceView = {
  landing: true,
  globePresentation: "landing",
  cutaway: null,
  inspection: null,
};
const layers = { kind: "map-layers", observation: null, radar: null } as const;

it("keeps one photographic Earth through landing and Explore", () => {
  expect(showsSatellite(live)).toBe(true);
  expect(showsSatellite({ ...live, globePresentation: { ...layers, base: "dayline" } })).toBe(true);
  expect(showsSatellite({ ...live, globePresentation: "dayline" })).toBe(true);
  expect(showsSatellite({ ...live, globePresentation: { ...layers, base: "landing" } })).toBe(true);
  expect(showsSatellite({ ...live, landing: false, globePresentation: layers })).toBe(true);
  expect(showsSatellite({ ...live, landing: false, globePresentation: null })).toBe(true);
});

it("releases the surface to stories, cutaways and recorded event inspections", () => {
  expect(showsSatellite({ ...live, landing: false, globePresentation: { ...layers, base: "dayline" } })).toBe(
    false,
  );
  expect(showsSatellite({ ...live, globePresentation: "planetarium" })).toBe(false);
  expect(showsSatellite({ ...live, cutaway: {} })).toBe(false);
  expect(showsSatellite({ ...live, cutaway: { descent: true } })).toBe(true);
  expect(showsSatellite({ ...live, inspection: {} })).toBe(false);
});

it("keeps the physical coastline under the New York archive on both surfaces", () => {
  const observation = {
    kind: "observation",
    cameraKey: "smoke:new-york",
    frame: { at: 1686160878000 },
    image: null,
    target: { lon: -74, lat: 40.7, zoom: 2.85 },
  } as const;
  expect(showsSatellite({ ...live, landing: false, globePresentation: observation })).toBe(true);
  expect(
    showsSatellite({
      ...live,
      landing: false,
      globePresentation: { ...observation, cameraKey: "unrelated" },
    }),
  ).toBe(false);
});

it("shows the georeferenced station traces on relief in the Tōhoku arrivals chapter", () => {
  expect(
    showsSatellite({
      ...live,
      landing: false,
      globePresentation: {
        kind: "observation",
        cameraKey: "rupture:tohoku-arrivals",
        frame: { at: Date.UTC(2011, 2, 11) },
        image: null,
        target: { lon: 139, lat: 31, zoom: 2.25 },
      },
    }),
  ).toBe(true);
});
